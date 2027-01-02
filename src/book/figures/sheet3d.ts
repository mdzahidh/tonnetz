// The app's map as a sheet in space (F248): the same triangles, lines and names as the flat map (torusModel, SPEC §3),
// on a surface that rolls into a tube and then joins into a torus. `surface` is the shape, kept here once and written
// again in the vertex shader; `glPainter` draws it with WebGL 2, by hand: no library.
//
// The sheet: x along the 5ths, y up the rows, at the map's true lengths. Rolling (0 … 1) curls it about the line of
// 5ths through its middle till its top row is its bottom row, three major 3rds up; the rows slide on the way by the
// half 5th each leans (three rows up is the same note one and a half 5ths along). It curls toward the reader, so that
// the two rows meet in front of them (F256, F257): what is then outside is the sheet's back, which carries the same names. Joining (0 … 1) bends the tube toward the
// reader, its middle line keeping its length, till its ends, twelve 5ths apart, meet in front too. Seen from above, the
// 5ths then run clockwise with home at the far side, as on the app's circle of fifths.
import { fret, xy, type TriKind } from '../../core/cd';
import { homeMap } from '../../view/homeMap';
import { ordered } from '../../models/naming';
import { keyWindow, torusModel } from '../../view/torus';
import { AFAR, type Near } from './turning';

export type V3 = [number, number, number];
export const L3 = xy([1, 0])[0], H = xy([0, 1])[1], TAU = 2 * Math.PI;
/** the tube's radius, and the ring's (to the tube's middle line) */
export const RT = (3 * H) / TAU, RR = (12 * L3) / TAU;

/** the map drawn: the whole torus of the key of C, home's row of 5ths the third from the bottom (rolled up, it runs along the top) */
const torusOf = (home: number) => { const flat = homeMap(home, '', 1), w = { center: 0, bottom: keyWindow(flat).bottom - 1 }; return { w, model: torusModel(flat, home, '', w) }; }, { w: W, model: MODEL } = torusOf(0), MID = W.bottom + 1.5;
const bare = (names: string[]) => ordered(names)[0].replace(/\s*\(.*$/, '').replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫');
export interface Tri { kind: TriKind; a: number; b: number; name: string; own: boolean }
export interface Note { a: number; b: number; pc: number; name: string; home: boolean }
const named = (m: typeof MODEL): { tris: Tri[]; notes: Note[] } => ({ tris: m.triangles.map(t => ({ kind: t.place[0], a: t.place[1], b: t.place[2], name: bare(t.names), own: !t.faded })), notes: m.notes.map(n => ({ a: n.a, b: n.b, pc: fret([n.a, n.b]), name: bare(n.names), home: n.root })) });
export const { tris: TRIS, notes: NOTES } = named(MODEL);
/** the same map in another major key, its names and its own part that key's (home: the key's root, 0 for C) */
export const mapIn = (home: number) => named(torusOf(home).model);

/** which sides of a triangle are the sheet's own edge: its 5th, its major 3rd, its minor 3rd (the side no other triangle shares) */
const HELD = new Set(TRIS.map(t => `${t.kind}|${t.a}|${t.b}`));
export const rimOf = ({ kind, a, b }: Tri): [number, number, number] => {
  const out = (k: TriKind, i: number, j: number) => (HELD.has(`${k}|${i}|${j}`) ? 0 : 1);
  return kind === 'up' ? [out('dn', a, b - 1), out('dn', a - 1, b), out('dn', a, b)] : [out('up', a, b + 1), out('up', a + 1, b), out('up', a, b)]; };
/** where the point (a, b) of the map lies on the sheet */
export const onSheet = (a: number, b: number, roll: number): [number, number] =>
  [L3 * (a + (roll * MID + (1 - roll) * b) / 2 - W.center), (b - MID) * H];
const sinc = (t: number) => (Math.abs(t) < 1e-3 ? 1 - (t * t) / 6 : Math.sin(t) / t);
/** how far the tube turns about its own middle line as its ends come round: a twelfth, till home's row of 5ths runs along the very top of the
 *  ring: all twelve are in sight, home at the far side */
const TOP = Math.PI / 2 + (MID * TAU) / 3;
export const tip = (join: number) => TOP * join;
/** where a point of the sheet stands in space: y up, z toward the reader */
export function surface([x, y]: [number, number], roll: number, join: number): V3 {
  const p = (y * roll) / RT, u = y * sinc(p), d = y * sinc(p / 2) * Math.sin(p / 2) - RT * roll, o = tip(join), c = Math.cos(o), s = Math.sin(o);
  const t = (x * join) / RR, r = u * s + d * c;                                   // (r: how far in front of the tube's middle line)
  return [x * sinc(t) - r * Math.sin(t), u * c - d * s, x * sinc(t / 2) * Math.sin(t / 2) + r * Math.cos(t)];
}
/** which way the sheet's printed side faces there */
export const facing = ([x, y]: [number, number], roll: number, join: number): V3 => {
  const p = (y * roll) / RT + tip(join), t = (x * join) / RR; return [-Math.sin(t) * Math.cos(p), -Math.sin(p), Math.cos(t) * Math.cos(p)]; };

/** what is seen: how far it is rolled and joined, how it is turned, the note lit, the family of lines brought out */
export interface View { roll: number; join: number; yaw: number; pitch: number; lit: number; way: Way; near?: Near }
export type Way = 'all' | '5ths' | 'maj3' | 'min3';
export interface Camera { mid: V3; dist: number; near: Near; turn(p: V3): V3 }
const FOCAL = 3.4;                                  // (a long lens: the flat map is flat, the ring is round)
const turned = (yaw: number, pitch: number) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return ([x, y, z]: V3): V3 => { const u = x * cy + z * sy, w = -x * sy + z * cy; return [u, y * cp - w * sp, y * sp + w * cp]; }; };
/** where the camera stands: the point it looks at, and how far off it is */
export interface Shot { mid: V3; dist: number }
/** the shot that holds every one of these looks whole, with room round them; its middle is theirs, seen from the angle `from` */
export function holding(looks: Omit<View, 'lit' | 'way'>[], from: { yaw: number; pitch: number }, aspect: number, pad = 0.55): Shot {
  const all = looks.map(v => NOTES.map(n => surface(onSheet(n.a, n.b, v.roll), v.roll, v.join))), at = turned(from.yaw, from.pitch), ps = all.flat().map(at);
  const [x, y, z] = [0, 1, 2].map(k => (Math.min(...ps.map(p => p[k])) + Math.max(...ps.map(p => p[k]))) / 2), w = z * Math.cos(from.pitch) - y * Math.sin(from.pitch);
  const cy = Math.cos(from.yaw), sy = Math.sin(from.yaw), mid: V3 = [x * cy - w * sy, y * Math.cos(from.pitch) + z * Math.sin(from.pitch), x * sy + w * cy];   // (turned back into the sheet's own space)
  const dist = Math.max(...looks.flatMap((v, i) => { const see = turned(v.yaw, v.pitch); return all[i].map(p => { const [a, b, c] = see([p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]]); return c + FOCAL * Math.max((Math.abs(a) + pad) / aspect, Math.abs(b) + pad); }); }));
  return { mid, dist };
}
export function camera(v: View, { mid, dist }: Shot): Camera { const turn = turned(v.yaw, v.pitch); return { mid, dist, near: v.near ?? AFAR, turn: p => turn([p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]]) }; }
/** a point of space on the picture (−1 … 1 each way), and how near it is */
export const project = (c: Camera, p: V3, aspect: number): V3 => { const [x, y, z] = c.turn(p), w = c.dist - z; return [(c.near.k * FOCAL * x) / aspect / w + c.near.x, (c.near.k * FOCAL * y) / w + c.near.y, z]; };
/** where each note stands on the picture; front: the face to be read faces the reader, the printed one while flat, the outside once rolled */
export function seen(v: View, c: Camera, aspect: number) {
  return NOTES.map(n => { const s = onSheet(n.a, n.b, v.roll), p = surface(s, v.roll, v.join), q = project(c, p, aspect), f = facing(s, v.roll, v.join);
    const [nx, ny, nz] = c.turn([f[0] + c.mid[0], f[1] + c.mid[1], f[2] + c.mid[2]]), e = c.turn(p); return { n, x: q[0], y: q[1], z: q[2], front: (nx * -e[0] + ny * -e[1] + nz * (c.dist - e[2]) > 0) === v.roll < 0.5 }; });
}

/** whether a nearer part of the sheet lies over the point (x, y) of the picture, z near */
export function covered(v: View, c: Camera, aspect: number, [x, y, z]: V3) {
  const N = 4, at = (a: number, b: number) => project(c, surface(onSheet(a, b, v.roll), v.roll, v.join), aspect);
  const over = (p: V3, q: V3, r: V3) => { const d = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (Math.abs(d) < 1e-9) return false;
    const s = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / d, t = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / d; return s >= 0 && t >= 0 && s + t <= 1 && p[2] + s * (q[2] - p[2]) + t * (r[2] - p[2]) > z + 0.25; };
  return TRIS.some(({ kind, a, b }) => { const P = (i: number, j: number) => (kind === 'up' ? at(a + i / N, b + j / N) : at(a + 1 - i / N, b + 1 - j / N));
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) if (over(P(i, j), P(i + 1, j), P(i, j + 1)) || (i + j < N - 1 && over(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)))) return true; return false; });
}

/** what is written on the sheet, each at its place: the chords' names, then the notes' */
export const WRITTEN: [number, number][] = [...TRIS.map((t): [number, number] => { const c = t.kind === 'up' ? 1 / 3 : 2 / 3; return [t.a + c, t.b + c]; }), ...NOTES.map((n): [number, number] => [n.a, n.b])];
/** the order they are drawn in, the farthest first, so that a nearer one lies over a farther (F258) */
export function backToFront(v: View, c: Camera): number[] {
  const near = WRITTEN.map(([a, b]) => c.turn(surface(onSheet(a, b, v.roll), v.roll, v.join))[2]);
  return near.map((_, i) => i).sort((i, j) => near[i] - near[j]);
}
/** how far off the sheet a name stands: clear of the small flat pieces the sheet is drawn in, and no more, or it would show through what is in front of it (F258) */
export const LIFT = 0.02;

export interface Painter { el: HTMLElement | SVGElement; draw(v: View, shot: (aspect: number) => Shot): void; stale(): void; free(): void }

// ---------------------------------------------------------------- WebGL
const COMMON = `#version 300 es
precision highp float;
uniform float roll, join_, tip, aspect, dist; uniform vec3 mid, near_; uniform vec2 turn; uniform vec4 grid;   // grid: L3, H, the middle row, the middle across
const float RT = ${RT.toFixed(6)}, RR = ${RR.toFixed(6)};
float sinc(float t) { return abs(t) < 1e-3 ? 1. - t * t / 6. : sin(t) / t; }
vec2 onSheet(vec2 ab) { return vec2(grid.x * (ab.x + mix(ab.y, grid.z, roll) * .5 - grid.w), (ab.y - grid.z) * grid.y); }
vec3 surface(vec2 s, out vec3 n) {
  float p = s.y * roll / RT, u = s.y * sinc(p), d = s.y * sinc(p * .5) * sin(p * .5) - RT * roll, t = s.x * join_ / RR, r = u * sin(tip) + d * cos(tip), f = p + tip;
  n = vec3(-sin(t) * cos(f), -sin(f), cos(t) * cos(f));
  return vec3(s.x * sinc(t) - r * sin(t), u * cos(tip) - d * sin(tip), s.x * sinc(t * .5) * sin(t * .5) + r * cos(t)); }
vec3 turned(vec3 p) { float cy = cos(turn.x), sy = sin(turn.x), cp = cos(turn.y), sp = sin(turn.y), w = -p.x * sy + p.z * cy;
  return vec3(p.x * cy + p.z * sy, p.y * cp - w * sp, p.y * sp + w * cp); }
vec4 lens(vec3 p) { float w = dist - p.z; return vec4(${FOCAL.toFixed(2)} * p.x / aspect * near_.x + near_.y * w, ${FOCAL.toFixed(2)} * p.y * near_.x + near_.z * w, (w * 101. - 200.) / 99., w); }   // (from 1 to 100 units away)
`;
const SHEET_V = `${COMMON}
in vec4 at; in vec3 rim; out vec2 ab; flat out vec2 kind; flat out vec3 edge; out vec3 nrm, pos;
void main() { vec3 n; vec3 p = turned(surface(onSheet(at.xy), n) - mid); ab = at.xy; kind = at.zw; edge = rim; nrm = turned(n); pos = p; gl_Position = lens(p); }`;
const SHEET_F = `${COMMON}
in vec2 ab; flat in vec2 kind; flat in vec3 edge; in vec3 nrm, pos; out vec4 color;
uniform vec3 paper, ink, major, minor_, accent, pick; uniform vec3 way; uniform float picked;   // way: the 5ths, the major 3rds, the minor 3rds, each 1 when it is the one brought out
void main() {
  float lean = (1. - roll) * .5;
  vec3 g = vec3(ab.y, ab.x, ab.x + ab.y), k = vec3(1. / grid.y, length(vec2(1. / grid.x, lean / grid.y)), length(vec2(1. / grid.x, (1. - lean) / grid.y)));   // (each family of lines: its count, and how fast it runs)
  vec3 d = abs(fract(g + .5) - .5) / k, aa = fwidth(g) / k * .8, w = mix(vec3(.028), mix(vec3(.02), vec3(.06), way), picked);
  vec3 on = 1. - smoothstep(max(w - aa, 0.), w + aa, d);
  on.z *= mix(smoothstep(.25, .45, abs(fract(ab.y * 9.) - .5) * 2. ), 1., way.z);
  on *= mix(vec3(1.), mix(vec3(.3), vec3(1.), way), picked);
  bool back = !gl_FrontFacing;
  vec3 c = mix(paper, kind.x > .5 ? major : minor_, kind.y > .5 ? 1. : .42); c = mix(c, ink, .1 * (back ? 1. - roll : roll));   // (the far face a shade darker, to be told from the near one: the back while flat, the inside of the tube)
  float line = max(on.x, max(on.y, on.z)), out_ = max(on.x * way.x, max(on.y * way.y, on.z * way.z)) * picked;
  c = mix(c, mix(paper, ink, .8), line * .9);
  vec3 rimmed = (1. - smoothstep(max(vec3(.12) - aa, 0.), vec3(.12) + aa, d)) * edge; c = mix(c, accent, max(rimmed.x, max(rimmed.y, rimmed.z)) * .75);   // (the edges that meet, in green, as the flat map frames them)
  c = mix(c, pick, out_);   // (the lines brought out, in the color of what is picked; where one is the seam too, the seam shows on both sides of it, F293)
  vec3 n = normalize(back ? -nrm : nrm); float lit = .7 + .36 * max(dot(n, normalize(vec3(-.35, .62, .7))), 0.);
  color = vec4(c * mix(1., min(lit, 1.03), smoothstep(0., .5, roll)), 1.); }`;
const NAME_V = `${COMMON}
in vec2 q; in vec4 at; in vec3 tag; out vec2 uv; flat out vec2 what; out float face; uniform float half_, cells;
float toward(vec3 p, vec3 n) { return dot(normalize(turned(n)), normalize(vec3(0., 0., dist) - turned(p - mid))); }
void main() { vec3 n; vec3 p = surface(onSheet(at.xy), n); float side = toward(p, n) < 0. ? -1. : 1.;   // (each name is on both faces, F250: seen from behind it is turned about, so that it reads)
  float stand = turned(surface(onSheet(at.xy) + vec2(0., .05), n)).y < turned(surface(onSheet(at.xy) - vec2(0., .05), n)).y ? -1. : 1.;   // (and stands the right way up wherever the sheet has carried it, F256)
  p = surface(onSheet(at.xy) + q * half_, n); vec3 e = turned(p + n * ${LIFT.toFixed(3)} * side - mid);
  face = side * toward(p, n); uv = (at.zw + vec2(q.x * side * stand * .5 + .5, .5 - q.y * stand * .5)) / cells; what = tag.xy; gl_Position = lens(e); }`;
const NAME_F = `${COMMON}
in vec2 uv; flat in vec2 what; in float face; out vec4 color; uniform sampler2D names; uniform vec3 paper, ink, pick, onAccent; uniform float lit;
void main() { if (face < 0.) discard; vec4 t = texture(names, uv);
  bool chosen = what.x >= 0. && abs(what.x - lit) < .5; vec3 disc = chosen ? pick : paper, mark = chosen ? onAccent : ink;
  float a = max(t.r, t.g) * smoothstep(0., .25, face) * what.y; color = vec4(mix(disc, mark, t.r / max(max(t.r, t.g), .001)) * a, a); }`;

/** every name once, as masks: red the ink (letters, the ring), green the note's disc */
function nameSheet(): { pic: HTMLCanvasElement; cells: number; at: Map<string, [number, number]> } {
  const keys = [...new Set([...NOTES.map(n => `n${n.name}`), ...TRIS.map(t => `t${t.name}`)])], cells = Math.ceil(Math.sqrt(keys.length)), S = 160, pic = document.createElement('canvas'), at = new Map<string, [number, number]>();
  pic.width = pic.height = cells * S; const c = pic.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, pic.width, pic.height);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalCompositeOperation = 'lighter';
  keys.forEach((k, i) => { const u = i % cells, v = Math.floor(i / cells), x = (u + 0.5) * S, y = (v + 0.5) * S, note = k[0] === 'n', s = k.slice(1); at.set(k, [u, v]);
    if (note) { c.fillStyle = '#0f0'; c.beginPath(); c.arc(x, y, 66, 0, TAU); c.fill(); c.strokeStyle = '#f00'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 64, 0, TAU); c.stroke(); }
    c.fillStyle = '#f00'; c.font = `${note ? 600 : 700} ${note ? 68 : 60}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`; c.fillText(s, x, y + 3, note ? 108 : 150); });
  return { pic, cells, at };
}
const INK = { paper: '--map-bg', ink: '--map-ink', major: '--maj-soft', minor_: '--min-soft', accent: '--accent', pick: '--mv-from', onAccent: '--on-ink' } as const;

/** the sheet drawn with WebGL 2 on a canvas; null where the browser has none */
export function glPainter(label: string): Painter | null {
  const el = document.createElement('canvas'); el.className = 'book-torus-gl'; el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
  let gl: WebGL2RenderingContext | null = null; try { gl = el.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch { /* none */ }
  if (!gl) return null;
  const g = gl; let kit: ReturnType<typeof build> | null = null, colors: Record<string, V3> | null = null, last: Parameters<Painter['draw']> | null = null;
  const build = () => {
    const program = (vs: string, fs: string) => { const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`torus: ${g.getProgramInfoLog(p)} ${(g.getAttachedShaders(p) ?? []).map(h => g.getShaderInfoLog(h)).join(' ')}`);
      const at = new Map<string, WebGLUniformLocation | null>(); return { p, u: (n: string) => { if (!at.has(n)) at.set(n, g.getUniformLocation(p, n)); return at.get(n)!; } }; };
    const buffer = (p: WebGLProgram, name: string, size: number, data: number[], each = 0) => { const i = g.getAttribLocation(p, name), b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), each ? g.DYNAMIC_DRAW : g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, size, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(i, each); return b; };
    // each triangle of the map in 100 small ones, so that it bends
    const sheet = program(SHEET_V, SHEET_F), N = 10, tris: number[] = [], rims: number[] = [];
    for (const t of TRIS) { const up = t.kind === 'up', P = (i: number, j: number) => tris.push(up ? t.a + i / N : t.a + 1 - i / N, up ? t.b + j / N : t.b + 1 - j / N, up ? 1 : 0, t.own ? 1 : 0), rim = rimOf(t);
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { P(i, j); P(i + 1, j); P(i, j + 1); if (i + j < N - 1) { P(i + 1, j); P(i + 1, j + 1); P(i, j + 1); } }
      for (let k = 0; k < 3 * N * N; k++) rims.push(...rim); }
    const sheetVao = g.createVertexArray(); g.bindVertexArray(sheetVao); buffer(sheet.p, 'at', 4, tris); buffer(sheet.p, 'rim', 3, rims);
    // each name on its own small piece of the sheet: it bends with it, and never leans
    const name = program(NAME_V, NAME_F), { pic, cells, at } = nameSheet(), M = 8, quad: number[] = [], spots: number[] = [], tags: number[] = [];
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) quad.push((2 * (i + u)) / M - 1, (2 * (j + v)) / M - 1);
    WRITTEN.forEach(([a, b], i) => { const t = TRIS[i], n = NOTES[i - TRIS.length]; spots.push(a, b, ...at.get(t ? `t${t.name}` : `n${n.name}`)!); tags.push(...(t ? [-1, t.own ? 1 : 0.55, 0] : [n.pc, 1, 0])); });
    const nameVao = g.createVertexArray(); g.bindVertexArray(nameVao); buffer(name.p, 'q', 2, quad); const lists = [{ b: buffer(name.p, 'at', 4, spots, 1), k: 4, from: spots }, { b: buffer(name.p, 'tag', 3, tags, 1), k: 3, from: tags }]; g.bindVertexArray(null);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, pic); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    const ext = g.getExtension('EXT_texture_filter_anisotropic'); if (ext) g.texParameterf(g.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return { sheet, sheetVao, corners: tris.length / 4, name, nameVao, quad: quad.length / 2, names: WRITTEN.length, lists, cells };
  };
  // the page's own colors, whatever its theme
  const read = () => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, s = getComputedStyle(el), out: Record<string, V3> = {};
    for (const [k, v] of Object.entries(INK)) { c.clearRect(0, 0, 1, 1); c.fillStyle = s.getPropertyValue(v).trim() || '#888'; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; out[k] = [d[0] / 255, d[1] / 255, d[2] / 255]; } return out; };
  const draw: Painter['draw'] = (v, shot) => {
    last = [v, shot]; if (g.isContextLost()) return;
    const w = Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(el.clientHeight * Math.min(2, devicePixelRatio || 1)); if (!w || !h) return;
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    kit ??= build(); colors ??= read();
    const aspect = w / h, c = camera(v, shot(aspect)), way = [v.way === '5ths' ? 1 : 0, v.way === 'maj3' ? 1 : 0, v.way === 'min3' ? 1 : 0];
    g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
    for (const p of [kit.sheet, kit.name]) { g.useProgram(p.p); g.uniform1f(p.u('roll'), v.roll); g.uniform1f(p.u('join_'), v.join); g.uniform1f(p.u('tip'), tip(v.join)); g.uniform1f(p.u('aspect'), aspect); g.uniform1f(p.u('dist'), c.dist); g.uniform3fv(p.u('mid'), c.mid); g.uniform3f(p.u('near_'), c.near.k, c.near.x, c.near.y); g.uniform2f(p.u('turn'), v.yaw, v.pitch); g.uniform4f(p.u('grid'), L3, H, MID, W.center);
      for (const [k, x] of Object.entries(colors)) if (p.u(k)) g.uniform3fv(p.u(k), x); }
    g.useProgram(kit.sheet.p); g.uniform3fv(kit.sheet.u('way'), way); g.uniform1f(kit.sheet.u('picked'), v.way === 'all' ? 0 : 1); g.disable(g.BLEND); g.depthMask(true); g.bindVertexArray(kit.sheetVao); g.drawArrays(g.TRIANGLES, 0, kit.corners);
    const order = backToFront(v, c); for (const { b, k, from } of kit.lists) { g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferSubData(g.ARRAY_BUFFER, 0, new Float32Array(order.flatMap(i => from.slice(i * k, i * k + k)))); }
    g.useProgram(kit.name.p); g.uniform1f(kit.name.u('half_'), 0.5); g.uniform1f(kit.name.u('cells'), kit.cells); g.uniform1f(kit.name.u('lit'), v.lit); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.bindVertexArray(kit.nameVao); g.drawArraysInstanced(g.TRIANGLES, 0, kit.quad, kit.names); g.depthMask(true); g.bindVertexArray(null);
  };
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; });
  el.addEventListener('webglcontextrestored', () => { if (last) draw(...last); });
  // (a browser keeps only some sixteen of these at once: one no longer on the page gives its place back)
  const lose = g.getExtension('WEBGL_lose_context');
  return { el, draw, stale: () => { colors = null; if (g.isContextLost()) lose?.restoreContext(); }, free: () => { if (!g.isContextLost()) lose?.loseContext(); } };
}
