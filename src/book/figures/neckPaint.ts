// The neck of neckShape.ts, a sheet of the map's triangles, and names, drawn together in space (tape-on-neck, F394): with WebGL 2 by hand, no library, the
// wood made by noise, a key light that throws shadows, lacquer and metal that mirror a pale room; where there is no WebGL, in plain lines.
// A point of the scene is in millimeters about the pivot, as the reader sees it at rest: x right, y up, z toward them. `turned` is the reader's turning.
import { S } from '../../view/svg';
import { END, OUTLINE, SHAFT, half, lane, neckMesh, pastTuner, postOf, wire, type V3 } from './neckShape';
import { svgBox } from './kit';
import { AFAR, type Near } from './turning';

export const W = 560, HT = 476;                            // (the picture's own units, as the flat figures')
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
/** the resting view: over the fretboard, nearly straight on, a third of a right angle from the body's side, so that the headstock is all seen and the strings run across (F397) */
const FOCAL = 665, CX = 272, CY = 112, AWAY = 300, PIVOT: V3 = [0, 0, -8], NEAR = 60, FAR = 1600, rad = (d: number) => (d * Math.PI) / 180;
const REST = (() => { const yaw = rad(32), tilt = rad(12), roll = rad(-65.2), back: V3 = [Math.sin(yaw), -Math.cos(yaw) * Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)], r = unit(cross(back.map(x => -x) as V3, [0, 0, 1])), u = cross(r, back.map(x => -x) as V3), c = Math.cos(roll), s = Math.sin(roll), eye = [20 + AWAY * back[0], AWAY * back[1], AWAY * back[2]];
  const rows = [r.map((x, k) => x * c + u[k] * s), u.map((x, k) => x * c - r[k] * s), back] as V3[]; return { rows, off: rows.map(q => dot(q, PIVOT.map((x, k) => x - eye[k]))) as V3 }; })();
/** where on the neck a point of the scene is, in the neck's own millimeters */
export const onNeckAt = (p: V3): V3 => [0, 1, 2].map(k => REST.rows[0][k] * p[0] + REST.rows[1][k] * p[1] + REST.rows[2][k] * p[2] + PIVOT[k]) as V3;
/** a point of the neck, in the scene */
export const toScene = (p: V3): V3 => { const d = [p[0] - PIVOT[0], p[1] - PIVOT[1], p[2] - PIVOT[2]]; return [dot(REST.rows[0], d), dot(REST.rows[1], d), dot(REST.rows[2], d)]; };
/** what stands straight up from the fretboard, and what points across it to string 1, in the scene */
export const OUT = REST.rows.map(r => r[2]) as V3, ACROSS = REST.rows.map(r => r[1]) as V3;
/** a point of the picture at rest, `deep` millimeters from the eye, in the scene; and how many millimeters one unit is there */
export const MAP_DEEP = 300, MM = MAP_DEEP / FOCAL;
export const onPage = (x: number, y: number): V3 => [(x - CX) * MM - REST.off[0], (CY - y) * MM - REST.off[1], -MAP_DEEP - REST.off[2]];

export interface View { yaw: number; pitch: number; near?: Near }
const spin = (v: View): V3[] => { const a = Math.cos(v.yaw), b = Math.sin(v.yaw), c = Math.cos(v.pitch), d = Math.sin(v.pitch); return [[a, 0, b], [d * b, c, -d * a], [-c * b, d, c * a]]; };
/** the eye's place from the pivot: farther off, and the pivot nearer the middle, the more it is turned, so that the near end of the neck stays in the picture */
const offset = (v: View): V3 => { const q = Math.min(1, Math.acos(Math.cos(v.yaw) * Math.cos(v.pitch)) / 0.85), k = q * q * (3 - 2 * q); return [REST.off[0] * (1 - k) + 34 * k * Math.cos(v.yaw), REST.off[1] * (1 - 0.65 * k), REST.off[2] - 270 * k]; };
/** a point of the scene on the picture, in its units, its depth from the eye, and how large a millimeter is there */
export function seen(p: V3, v: View): { x: number; y: number; deep: number; mm: number } { const m = spin(v), o = offset(v), z = -(dot(m[2], p) + o[2]), mm = FOCAL / z, n = v.near ?? AFAR; return { x: W / 2 + n.k * (CX + mm * (dot(m[0], p) + o[0]) - W / 2) + (n.x * W) / 2, y: HT / 2 + n.k * (CY - mm * (dot(m[1], p) + o[1]) - HT / 2) - (n.y * HT) / 2, deep: z, mm: mm * n.k }; }

/** how a name lying in its surface is leaned and shortened on the picture: where a unit along its line goes, and one down it */
export function laid(m: Mark, v: View): [number, number, number, number] { const s = spin(v), o = offset(v), to = (a: V3): V3 => [dot(s[0], a), dot(s[1], a), dot(s[2], a)], e = to(m.p).map((x, i) => -x - o[i]) as V3; let n = m.out ?? [0, 0, 1] as V3, u = m.up ?? [0, 1, 0] as V3; if (dot(to(n), e) < 0) n = n.map(x => -x) as V3; if (to(u)[1] < 0) u = u.map(x => -x) as V3;
  const r = cross(u, n), c = seen(m.p, v), at = (d: V3, k: number): [number, number] => { const q = seen([m.p[0] + d[0] * k, m.p[1] + d[1] * k, m.p[2] + d[2] * k], v); return [(q.x - c.x) / c.mm, (q.y - c.y) / c.mm]; }; return [...at(r, 1), ...at(u, -1)]; }

/** a triangle of the map: its corners opposite its 5th, its major 3rd and its minor 3rd; which part of a larger one it is (k: that one's weights at the corners); */
export interface Face { p: [V3, V3, V3]; k?: [V3, V3, V3]; up: boolean; /** 0 the map, 1 a strip of tape, 2 a chord's shape lit on the neck */ kind: 0 | 1 | 2; lit?: boolean; name?: string; /** pale, 0 to 1: outside the key's own part, as on the app's map; of a strip that is down, 1 and more: how clear it has become; rim: its 5th is the map's own top or bottom edge, drawn in green as the torus has it */ pale?: number; rim?: boolean;
  /** how far along the strip each corner is, and up it; the strip is torn off at lo and hi */ tear?: { i: V3; b: V3; lo: number; hi: number }; fade?: number;
  /** how far each corner has become tape, from the map's own paper (0) to clear film (1, as a strip has if nothing is said); fly: it is off the neck, and throws a shadow on it */ film?: V3; fly?: boolean }
export interface Mark { p: V3; name: string; /** a note's disc, a chord's name, a string's letter */ kind: 'note' | 'chord' | 'string'; size: number; state?: 'tone' | 'root' | 'other' | 'over' | 'step'; /** the note of a chord that points down: in the minor's color */ down?: boolean; alpha?: number; /** how far it is lifted toward the eye, in mm: no more than its own surface needs, so that what hangs in front of it hides it (F404) */ pull: number; /** it lies in the surface it is written on (F397): what stands straight out of that, and which way in it is the letters' up; the map's own, if nothing is said */ out?: V3; up?: V3 }
export interface Scene { faces: Face[]; marks: Mark[]; /** the sides of a chord's shape, point up or down */ bars: { a: V3; b: V3; up: boolean }[]; /** arrows, each through its points to its tip, lying in the surface `out` stands on (F405) */ arrows: { ps: V3[]; out: V3 }[]; /** how far the buttons of strings 1 and 2 are lit, 0 to 1 */ glow: number; /** how far the buttons of strings 1 and 2 are turned */ peg: number; /** how dark the shadow of the strip on its way is */ shade: number }
export interface Painter { el: HTMLElement | SVGElement; /** whether it can show a strip bent, and torn */ fine: boolean; draw(s: Scene, v: View): void; stale(): void; free(): void }

const LENS = `uniform mat3 spin; uniform vec3 off, near_;
vec4 lens(vec3 v) { vec3 c = v + off; float w = -c.z; vec4 q = vec4(${(2 * CX / W - 1).toFixed(6)} * w + ${(2 * FOCAL / W).toFixed(6)} * c.x, ${(1 - 2 * CY / HT).toFixed(6)} * w + ${(2 * FOCAL / HT).toFixed(6)} * c.y, (w * ${FAR + NEAR}. - ${2 * FAR * NEAR}.) / ${FAR - NEAR}., w); q.xy = q.xy * near_.x + near_.yz * w; return q; }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DShadow;`;
// the room: pale above, dim below, and three soft boxes; `soft` blurs their edges
const ROOM = `uniform vec3 up, box[9]; const vec3 SIZE[3] = vec3[3](vec3(.62, .36, 3.1), vec3(.5, .28, 1.5), vec3(.3, .4, 1.6)); const vec3 TINT[3] = vec3[3](vec3(1., .975, .93), vec3(.95, .98, 1.), vec3(1.));
vec3 room(vec3 d) { return mix(vec3(.30, .27, .24), vec3(.80, .81, .83), smoothstep(-.5, .9, dot(d, up))) * .62; }
vec3 mirror(vec3 d, float soft) { vec3 c = room(d); for (int i = 0; i < 3; i++) { float z = dot(d, box[i * 3]); if (z <= .01) continue; vec2 q = abs(vec2(dot(d, box[i * 3 + 1]), dot(d, box[i * 3 + 2])) / z); vec2 m = 1. - smoothstep(SIZE[i].xy - soft, SIZE[i].xy + soft, q); c += TINT[i] * SIZE[i].z * m.x * m.y; } return c; }
vec3 screen(vec3 c) { c = mix(c, .6 + .4 * (1. - exp(-(c - .6) / .4)), step(.6, c)); return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
const SOLID_V = `${HEAD}
in vec3 at, nor; in vec2 tag; uniform mat3 model; uniform vec3 pivot, shaft, pegs[2]; uniform float peg; uniform mat3 light; uniform vec3 mid, reach; uniform bool dark; ${LENS}
out vec3 pos, nrm, view, sun; flat out int mat_; flat out float turns;
vec3 about(vec3 p, float a) { return p * cos(a) + cross(shaft, p) * sin(a) + shaft * dot(shaft, p) * (1. - cos(a)); }
void main() { vec3 p = at, n = nor; int part = int(tag.y + .5); turns = part == 1 || part == 2 ? 1. : 0.; if (part == 1 || part == 2) { vec3 c = pegs[part - 1]; p = c + about(p - c, peg); n = about(n, peg); }
  pos = p; nrm = n; mat_ = int(tag.x + .5); sun = (p + (dark ? 0. : .35) * n - mid) * light / reach; if (dark) { gl_Position = vec4(sun, 1.); return; } view = spin * model * (p - pivot); gl_Position = lens(view); }`;
const SOLID_F = `${HEAD}
in vec3 pos, nrm, view, sun; flat in int mat_; flat in float turns; uniform float glow; uniform vec3 step_; uniform bool dark; uniform mat3 model; uniform mat3 spin; uniform vec3 off; uniform sampler2D wood; uniform sampler2DShadow shadeA, shadeB; uniform float shade; out vec4 color; ${ROOM}
float lit(sampler2DShadow s, vec3 q, float w) { float t = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) t += texture(s, vec3(q.xy + vec2(i, j) * vec2(w, 2. * w), q.z)); return t / 9.; }
void main() { if (dark) { color = vec4(1.); return; }
  vec3 n = normalize(spin * model * nrm), e = normalize(-(view + off)); if (dot(n, e) < 0.) n = normalize(n - 1.02 * dot(n, e) * e);
  vec3 q = sun * .5 + .5; q.z -= .0016; float sh = lit(shadeA, q, .0007) * (shade > 0. ? mix(1., lit(shadeB, q, .004), shade) : 1.), nv = max(dot(n, e), .02), f = pow(1. - nv, 5.);
  bool metal = mat_ >= 1 && mat_ <= 3; vec3 base = vec3(.8, .74, .58); float gloss = .05;
  if (mat_ == 0) { vec3 w = texture(wood, vec2((pos.x + 200.) / 440., (pos.y - pos.z * .9 + 50.) / 130.)).rgb; base = w * w * vec3(.97, .88, .74); gloss = .03; } else if (mat_ == 5) { base = vec3(.012); gloss = .25; }
  vec3 r = reflect(-e, n), c;
  if (metal) { vec3 f0 = mat_ == 1 ? vec3(.77, .765, .75) : mat_ == 2 ? vec3(.76, .74, .7) : vec3(.62, .6, .56); vec3 m = mirror(r, mat_ == 1 ? .1 : mat_ == 2 ? .05 : .3) * 1.1 + .1; float down = smoothstep(.1, -.35, dot(r, normalize(up))) * step(-9., pos.z); m = mix(m, vec3(.42, .25, .1), down * .75); c = m * mix(f0, vec3(1.), f) * mix(.55, 1., sh); }
  else { vec3 d = room(n) * mix(.8, 1., sh); for (int i = 0; i < 3; i++) d += TINT[i] * (i == 0 ? .88 * sh : i == 1 ? .27 : .24) * max(dot(n, box[i * 3]), 0.); float k = .045 + .955 * f; c = base * d * (1. - k) + mirror(r, gloss + .04) * k * mix(.35, 1., sh); }
  c = screen(c); c = mix(c, step_ * (.55 + .8 * dot(c, vec3(.333))), .88 * glow * turns); color = vec4(c, 1.); }`;
// the wood, once, on a picture: streaks along the neck, growth rings cut flat, a little figure across, flecks
const WOOD_V = `${HEAD}
in vec2 q; out vec2 uv; void main() { uv = q; gl_Position = vec4(q * 2. - 1., 0., 1.); }`;
const WOOD_F = `${HEAD}
in vec2 uv; out vec4 color;
float h(vec2 p) { uvec2 q = uvec2(ivec2(p) + 32768) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; return float(n & 0xffffffu) / 16777215.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1)), f.x), f.y); }
float fbm(vec2 p, int o) { float s = 0., a = .5; for (int i = 0; i < o; i++) { s += a * noise(p); a *= .5; p = p * 2.03 + 17.; } return s; }
void main() { vec2 p = vec2(uv.x * 440. - 200., uv.y * 130. - 50.);
  float r = sqrt((p.y - 9.) * (p.y - 9.) * .55 + 2116.) + 9. * fbm(p * vec2(.006, .03) + 3., 3) + p.x * .012, ring = .5 + .5 * sin(r * 1.55 + 2.2 * fbm(p * vec2(.01, .12), 3)); ring *= ring * ring;
  float streak = fbm(p * vec2(.013, 1.1) + 11., 4), fine = fbm(p * vec2(.05, 4.5), 3), broad = fbm(p * vec2(.006, .055) + 7., 2), figure = fbm(p * vec2(.11, .022) + 5., 2), fleck = smoothstep(.66, .74, noise(p * vec2(.12, 2.6))) * smoothstep(.5, .7, noise(p * vec2(.03, .2) + 9.));
  vec3 c = mix(vec3(.74, .415, .135), vec3(.90, .585, .235), smoothstep(.2, .62, broad)) * (1. - .13 * ring) * (.84 + .34 * streak) * (.94 + .12 * fine) * (.9 + .2 * figure); color = vec4(sqrt(mix(c, c * vec3(.62, .5, .38), .55 * fleck)), 1.); }`;
const FACE_V = `${HEAD}
in vec3 at, k; in vec4 tear; in vec4 tag; in float soft; uniform bool dark; uniform mat3 model; uniform vec3 pivot; uniform mat3 light; uniform vec3 mid, reach; ${LENS}
out vec3 w, view; out vec4 torn; out vec4 what; out float dim;
void main() { w = k; torn = tear; what = tag; dim = soft; if (dark) { gl_Position = vec4((at * model + pivot - mid) * light / reach, 1.); return; } view = spin * at; gl_Position = lens(view); }`;
const FACE_F = `${HEAD}
in vec3 w, view; in vec4 torn; in vec4 what; in float dim; uniform bool dark; uniform vec3 off, ink, paper, accent, major, minor_, litMaj, litMin; uniform float thick; out vec4 color; ${ROOM}
void main() { float zig = .075 * (abs(fract(torn.y * 4.) - .5) * 4. - 1.), lo = torn.x - torn.z - zig, hi = torn.w + zig - torn.x; if (lo < 0. || hi < 0.) discard; if (dark) { color = vec4(1.); return; }
  vec3 d = w / max(fwidth(w), 1e-6), on = 1. - smoothstep(thick - .6, thick + .6, d); on.z *= smoothstep(.25, .45, abs(fract(w.x / max(w.x + w.y, 1e-4) * 9.) - .5) * 2.); float line = clamp(max(on.x, max(on.y, on.z)), 0., 1.);
  float film = what.z, flags = floor(what.y + .5); bool chosen = mod(flags, 2.) > .5; vec3 base = what.x > .5 ? major : minor_, pick = what.x > .5 ? litMaj : litMin; float clear = max(dim - 1., 0.); vec3 c = mix(mix(paper, base, mix(1., .42, min(dim, 1.))), base, film); float a = mix(1., .8 - .3 * clear, film); if (chosen) { bool on_ = film > .5; c = on_ ? pick : mix(paper, pick, .5); a = on_ ? .72 : 1.; line *= on_ ? 0. : 1.; }
  if (film > 0. && !chosen) { vec3 n = normalize(cross(dFdx(view), dFdy(view))), e = normalize(-(view + off)); if (dot(n, e) < 0.) n = -n; vec3 m = mirror(reflect(-e, n), .25); c *= mix(1., .86 + .16 * max(dot(n, box[0]), 0.), film); float g = .05 + .5 * pow(1. - max(dot(n, e), 0.), 4.); c += clamp(screen(m) - .55, 0., 1.) * g * 1.6 * film; float rim = (1. - smoothstep(.0, .07, min(lo, hi))) * film; c = mix(c, vec3(1.), rim * .8); a = mix(a, .95, rim * .6); }
  c = mix(c, mix(paper, ink, .8), line * .9); if (mod(flags, 4.) > 1.5) { float rim = 1. - smoothstep(thick * 3.2 - .6, thick * 3.2 + .6, d.x); c = mix(c, accent, rim * .75); } a = mix(a, 1., line * .8) * what.w; if (a < .02) discard; c = clamp(c, 0., 1.); color = vec4(c * a, a); }`;
const MARK_V = `${HEAD}
in vec2 q; in vec4 at, cell; in vec2 tag; in vec3 nor, top; uniform float cells; ${LENS}
out vec2 uv; flat out vec2 what;
// (a name is a piece of the surface it lies on, seen from either face; from behind, or upside down, it is turned about so that it reads, as on the torus)
void main() { vec3 v = spin * at.xyz, e = normalize(-(v + off)), n = spin * nor, u = spin * top; if (dot(n, e) < 0.) n = -n; if (u.y < 0.) u = -u; v += e * cell.w + (cross(u, n) * q.x + u * q.y) * at.w; uv = (cell.xy + vec2(q.x * .5 + .5, .5 - q.y * .5)) / cells; what = vec2(tag.x, tag.y * smoothstep(.02, .14, dot(n, e))); gl_Position = lens(v); }`;
const MARK_F = `${HEAD}
in vec2 uv; flat in vec2 what; out vec4 color; uniform sampler2D names; uniform vec3 paper, ink, litMaj, litMin, step_, onAccent;
void main() { vec4 t = texture(names, uv); int s = int(what.x + .5); bool over = s == 6; if (over) s = 0; vec3 pick = s == 7 ? step_ : s > 3 ? litMin : litMaj; if (s == 7) s = 2; if (s > 3) s -= 3; vec3 disc = s == 2 ? pick : paper, mark = s == 2 || over ? onAccent : s == 3 ? vec3(.702, .149, .118) : ink; float ring = t.b; vec3 c = mix(disc, mark, t.r / max(max(t.r, t.g), .001)); if (s == 1 || s == 2) c = mix(c, pick, ring); float a = max(t.r, max(t.g, (s == 1 || s == 2) ? ring : 0.)) * what.y; if (a < .01) discard; color = vec4(c * a, a); }`;
const BAR_V = `${HEAD}
in vec3 at; in float up_; ${LENS}
out float way; void main() { way = up_; gl_Position = lens(at); }`;
const BAR_F = `${HEAD}
in float way; uniform vec3 litMaj, litMin, step_; out vec4 color; void main() { color = vec4(way > 1.5 ? step_ : way > .5 ? litMaj : litMin, 1.); }`;

const INK = { accent: '--accent', paper: '--map-bg', ink: '--map-ink', major: '--maj-soft', minor_: '--min-soft', litMaj: '--maj-lit', litMin: '--min-lit', /** what is walked, as on the torus */ step_: '--mv-from', onAccent: '--on-ink' } as const;
const CELL = 128, COLS = 10;
/** every name once, as masks: red the letters and a note's ring, green its disc, blue the wider ring of a note picked out */
function nameSheet(): { pic: HTMLCanvasElement; of(m: Mark): [number, number]; take(ms: Mark[]): boolean } {
  const pic = document.createElement('canvas'), at = new Map<string, [number, number]>(); pic.width = pic.height = CELL * COLS; const c = pic.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, pic.width, pic.height); c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalCompositeOperation = 'lighter'; const key = (m: Mark) => `${m.kind === 'note' ? 'n' : 't'}${m.name}`;
  return { pic, of: m => at.get(key(m))!, take(ms) { let fresh = false; for (const m of ms) { const k = key(m); if (at.has(k)) continue; fresh = true; const u = at.size % COLS, v = Math.floor(at.size / COLS), x = (u + 0.5) * CELL, y = (v + 0.5) * CELL, note = m.kind === 'note'; at.set(k, [u, v]);
    if (note) { c.fillStyle = '#0f0'; c.beginPath(); c.arc(x, y, 50, 0, 7); c.fill(); c.strokeStyle = '#f00'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 48.5, 0, 7); c.stroke(); c.strokeStyle = '#00f'; c.lineWidth = 11; c.beginPath(); c.arc(x, y, 50, 0, 7); c.stroke(); }
    c.fillStyle = '#f00'; c.font = `${note ? 600 : 700} ${note ? 52 : 50}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`; c.fillText(m.name, x, y + 3, note ? 84 : 122); } return fresh; } };
}
/** how much larger than what it shows a mark's square is: a note's disc is 50 of its 64; a name's letters are 50 high */
const HALF = { note: 64 / 50, chord: 64 / 50, string: 64 / 50 };

function glPainter(label: string): Painter | null {
  const el = document.createElement('canvas'); el.className = 'book-neck-gl'; el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
  let gl: WebGL2RenderingContext | null = null; try { gl = el.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch { /* none */ }
  if (!gl) return null;
  const g = gl; let kit: ReturnType<typeof build> | null = null, colors: Record<string, V3> | null = null, last: [Scene, View] | null = null; let mesh: ReturnType<typeof neckMesh> | null = null;
  const build = () => {
    const program = (vs: string, fs: string) => { const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`neck: ${(g.getAttachedShaders(p) ?? []).map(h => g.getShaderInfoLog(h)).join(' ')} ${g.getProgramInfoLog(p)}`.replace(/\s+/g, ' '));
      const at = new Map<string, WebGLUniformLocation | null>(); return { p, u: (n: string) => { if (!at.has(n)) at.set(n, g.getUniformLocation(p, n)); return at.get(n)!; } }; };
    /** a list of corners (or, each: of marks), its values side by side */
    const list = (p: WebGLProgram, parts: [string, number][], each = 0) => { const b = g.createBuffer(), n = parts.reduce((t, x) => t + x[1], 0); g.bindBuffer(g.ARRAY_BUFFER, b); let o = 0; for (const [name, k] of parts) { const i = g.getAttribLocation(p, name); if (i >= 0) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, n * 4, o * 4); g.vertexAttribDivisor(i, each); } o += k; } return b; };
    const vao = (make: () => WebGLBuffer | null) => { const v = g.createVertexArray(); g.bindVertexArray(v); const b = make(); g.bindVertexArray(null); return { v, b }; };
    const solid = program(SOLID_V, SOLID_F), face = program(FACE_V, FACE_F), mark = program(MARK_V, MARK_F), bar = program(BAR_V, BAR_F), wood = program(WOOD_V, WOOD_F); mesh ??= neckMesh();
    const neck = vao(() => { const b = list(solid.p, [['at', 3], ['nor', 3], ['tag', 2]]); g.bufferData(g.ARRAY_BUFFER, mesh!.data, g.STATIC_DRAW); return b; }), faces = vao(() => list(face.p, [['at', 3], ['k', 3], ['tear', 4], ['tag', 4], ['soft', 1]])), bars = vao(() => list(bar.p, [['at', 3], ['up_', 1]])), quad = new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]);
    const marks = vao(() => { list(mark.p, [['q', 2]]); g.bufferData(g.ARRAY_BUFFER, quad.map(x => 2 * x - 1), g.STATIC_DRAW); return list(mark.p, [['at', 4], ['cell', 4], ['tag', 2], ['nor', 3], ['top', 3]], 1); }), sheet = vao(() => { const b = list(wood.p, [['q', 2]]); g.bufferData(g.ARRAY_BUFFER, quad, g.STATIC_DRAW); return b; });
    const picture = (w: number, h: number) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (w) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); return t; }, sharp = () => { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    const grain = picture(2048, 512), fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, grain, 0); g.viewport(0, 0, 2048, 512); g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.useProgram(wood.p); g.bindVertexArray(sheet.v); g.drawArrays(g.TRIANGLES, 0, 6); g.bindVertexArray(null); sharp();
    const shadow = (w: number, h: number) => { const t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, w, h); for (const [k, x] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, x);
      g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return { t, f, w, h, key: '' }; };
    g.useProgram(solid.p); ['wood', 'shadeA', 'shadeB'].forEach((n, i) => g.uniform1i(solid.u(n), i));
    const cast = shadow(2048, 1024), cast2 = shadow(1024, 512); g.bindFramebuffer(g.FRAMEBUFFER, null);
    return { solid, face, mark, bar, neck, faces, bars, marks, grain, cast, cast2, names: nameSheet(), page: picture(0, 0), sharp };
  };
  const read = () => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, s = getComputedStyle(el), out: Record<string, V3> = {};
    for (const [k, v] of Object.entries(INK)) { c.clearRect(0, 0, 1, 1); c.fillStyle = s.getPropertyValue(v).trim() || '#888'; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; out[k] = [d[0] / 255, d[1] / 255, d[2] / 255]; } return out; };
  const columns = (rows: V3[]) => [0, 1, 2].flatMap(k => rows.map(r => r[k]));
  /** the soft boxes, as the eye sees them at rest: they stay with the reader when the neck is turned */
  const BOXES = ([[-0.45, 0.75, 0.9], [0.75, -0.9, 0.55], [-1, -0.35, 0.35]] as V3[]).flatMap(d => { const u = unit(d), a = unit(cross([0, 0, 1], u)), b = cross(u, a); return [u, a, b].flatMap(q => REST.rows.map(r => dot(r, q))); });
  const draw: Painter['draw'] = (s, v) => {
    last = [s, v]; if (g.isContextLost()) return; const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * ratio), h = Math.round(el.clientHeight * ratio); if (!w || !h) return; if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    kit ??= build(); colors ??= read(); const k = kit, m = spin(v), o = offset(v), turn = columns(m), model = columns(REST.rows), at = v.near ?? AFAR;
    // the light, in the neck's own space, turned with the reader's turning
    const lv = BOXES.slice(0, 3), ls = [0, 1, 2].map(i => m[0][i] * lv[0] + m[1][i] * lv[1] + m[2][i] * lv[2]), L = unit([0, 1, 2].map(i => REST.rows[0][i] * ls[0] + REST.rows[1][i] * ls[1] + REST.rows[2][i] * ls[2]) as V3), A = unit(([1, 0, 0] as V3).map((x, i) => x - L[i] * L[0]) as V3), B = cross(L, A), light = [...A, ...B, ...L];
    const all = (p: typeof k.solid) => { g.useProgram(p.p); g.uniformMatrix3fv(p.u('spin'), false, turn); g.uniform3fv(p.u('off'), o); g.uniform3f(p.u('near_'), at.k, at.x, at.y); g.uniformMatrix3fv(p.u('model'), false, model); g.uniform3fv(p.u('pivot'), PIVOT); g.uniformMatrix3fv(p.u('light'), false, light); g.uniform3f(p.u('mid'), 20, 0, -5); g.uniform3f(p.u('reach'), 250, 100, -260); g.uniform3fv(p.u('up'), REST.rows.map(r => r[2])); g.uniform3fv(p.u('box'), BOXES); for (const [n, c] of Object.entries(colors!)) if (p.u(n)) g.uniform3fv(p.u(n), c); };
    // the map; the strips, the farthest first, since one is seen through another; a chord's shape; and once more, for its shadow, what is off the neck
    const corners: number[] = [], split = [0, 0, 0, 0], deep = (f: Face) => dot(m[2], f.p[0]) + dot(m[2], f.p[1]) + dot(m[2], f.p[2]), strips = s.faces.filter(f => f.kind === 1).map(f => [deep(f), f] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    [s.faces.filter(f => !f.kind), strips, s.faces.filter(f => f.kind === 2), strips.filter(f => f.fly)].forEach((fs, part) => { for (const f of fs) for (let i = 0; i < 3; i++) { const t = f.tear; corners.push(...f.p[i], ...(f.k ? f.k[i] : i === 0 ? [1, 0, 0] : i === 1 ? [0, 1, 0] : [0, 0, 1]), t ? t.i[i] : 0, t ? t.b[i] : 0, t ? t.lo : -9, t ? t.hi : 9, f.up ? 1 : 0, (f.lit || f.kind === 2 ? 1 : 0) + (f.rim ? 2 : 0), f.kind ? (f.film ? f.film[i] : 1) : 0, f.fade ?? 1, f.pale ?? 0); } split[part] = corners.length / 15; });
    g.bindBuffer(g.ARRAY_BUFFER, k.faces.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(corners), g.DYNAMIC_DRAW);
    // shadows: the neck's on itself, and the strips' on the neck
    all(k.solid); g.uniform3fv(k.solid.u('shaft'), SHAFT); g.uniform3fv(k.solid.u('pegs'), [...pastTuner(0, 28), ...pastTuner(1, 28)]); g.uniform1f(k.solid.u('peg'), s.peg); g.uniform1i(k.solid.u('dark'), 1); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.BLEND); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, null);
    const key = `${v.yaw}|${v.pitch}|${s.peg}`; if (k.cast.key !== key) { k.cast.key = key; g.bindFramebuffer(g.FRAMEBUFFER, k.cast.f); g.viewport(0, 0, k.cast.w, k.cast.h); g.clear(g.DEPTH_BUFFER_BIT); g.bindVertexArray(k.neck.v); g.drawArrays(g.TRIANGLES, 0, mesh!.corners); }      // (the neck's own, only when something of it has turned)
    g.bindFramebuffer(g.FRAMEBUFFER, k.cast2.f); g.viewport(0, 0, k.cast2.w, k.cast2.h); g.clear(g.DEPTH_BUFFER_BIT); all(k.face); g.uniform1i(k.face.u('dark'), 1); g.bindVertexArray(k.faces.v); if (s.shade) g.drawArrays(g.TRIANGLES, split[2], split[3] - split[2]);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.useProgram(k.solid.p); g.uniform1i(k.solid.u('dark'), 0); g.uniform1f(k.solid.u('shade'), s.shade); g.uniform1f(k.solid.u('glow'), s.glow); [k.grain, k.cast.t, k.cast2.t].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.bindVertexArray(k.neck.v); g.drawArrays(g.TRIANGLES, 0, mesh!.corners);
    g.useProgram(k.face.p); g.uniform1i(k.face.u('dark'), 0); g.uniform1f(k.face.u('thick'), 0.62 * ratio); g.bindVertexArray(k.faces.v); g.drawArrays(g.TRIANGLES, 0, split[1]); g.depthMask(false); g.drawArrays(g.TRIANGLES, split[1], split[2] - split[1]);
    // the lines of a chord's shape, flat on the neck
    const look = (p: V3, n: V3, j: number): V3 => { const a = [0, 1, 2].map(i => p[i] + n[i] * j) as V3, q: V3 = [dot(m[0], a), dot(m[1], a), dot(m[2], a)], e = unit([-q[0] - o[0], -q[1] - o[1], -q[2] - o[2]]); return [q[0] + e[0], q[1] + e[1], q[2] + e[2]]; }, ribbon = s.bars.flatMap(({ a, b, up }) => { const n = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], OUT)), w = 0.6; return [look(a, n, w), look(a, n, -w), look(b, n, w), look(a, n, -w), look(b, n, -w), look(b, n, w)].flatMap(q => [...q, up ? 1 : 0]); });
    const heads: number[] = []; for (const { ps, out } of s.arrows) { const { line, head } = arrowParts(ps, out); for (const q of line) ribbon.push(...look(q, out, 0), 2); for (const q of head) heads.push(...look(q, out, 0.6), 2); }
    if (ribbon.length) { all(k.bar); g.bindVertexArray(k.bars.v); g.bindBuffer(g.ARRAY_BUFFER, k.bars.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(ribbon), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, ribbon.length / 4); }
    // the names, the farthest first
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, k.page); if (k.names.take(s.marks)) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, k.names.pic); k.sharp(); }
    const order = s.marks.map(q => [dot(m[2], q.p), q] as const).sort((a, b) => a[0] - b[0]), list = order.flatMap(([, q]) => [...q.p, q.size * HALF[q.kind], ...k.names.of(q), 0, q.pull, q.state === 'tone' ? (q.down ? 4 : 1) : q.state === 'root' ? (q.down ? 5 : 2) : q.state === 'other' ? 3 : q.state === 'over' ? 6 : q.state === 'step' ? 7 : 0, q.alpha ?? 1, ...(q.out ?? [0, 0, 1]), ...(q.up ?? [0, 1, 0])]);
    all(k.mark); g.uniform1i(k.mark.u('names'), 3); g.uniform1f(k.mark.u('cells'), COLS); g.bindVertexArray(k.marks.v); g.bindBuffer(g.ARRAY_BUFFER, k.marks.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(list), g.DYNAMIC_DRAW); g.drawArraysInstanced(g.TRIANGLES, 0, 6, order.length);
    // (an arrow's head passes over the notes it comes to)
    if (heads.length) { all(k.bar); g.bindVertexArray(k.bars.v); g.bindBuffer(g.ARRAY_BUFFER, k.bars.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(heads), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, heads.length / 4); }
    g.depthMask(true); g.bindVertexArray(null); g.activeTexture(g.TEXTURE0);
  };
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; }); el.addEventListener('webglcontextrestored', () => { if (last) draw(...last); });
  // (a browser keeps only some sixteen of these at once: one no longer on the page gives its place back)
  const lose = g.getExtension('WEBGL_lose_context');
  return { el, fine: true, draw, stale: () => { colors = null; if (g.isContextLost()) lose?.restoreContext(); }, free: () => { if (!g.isContextLost()) lose?.loseContext(); } };
}

/** an arrow's line, as triangles, to where its head begins; and its head, its tip at the last point */
export function arrowParts(ps: V3[], out: V3): { line: V3[]; head: V3[] } {
  const go = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], way = (a: V3, b: V3) => go(b, a, -1), LONG = 6.5, WIDE = 3.9, THICK = 1.25, tip = ps[ps.length - 1], line: V3[] = []; let from = ps.length - 2; while (from > 0 && Math.hypot(...way(ps[from], tip)) < 0.5) from--;
  const d = way(ps[from], tip), l = Math.hypot(...d); if (l < 1e-6) return { line, head: [] }; const u = unit(d), end = go(tip, u, -LONG), side = unit(cross(u, out));
  for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], last = i === ps.length - 1, b = last ? (l > LONG ? end : a) : ps[i], e = way(a, b); if (Math.hypot(...e) < 1e-6) continue; const n = unit(cross(unit(e), out)), [p, q, r, s] = [go(a, n, THICK), go(a, n, -THICK), go(b, n, THICK), go(b, n, -THICK)]; line.push(p, q, r, q, s, r); }
  return { line, head: [tip, go(end, side, WIDE), go(end, side, -WIDE)] };
}

/** the same scene in plain SVG, for a browser with no WebGL 2 */
function plainPainter(label: string): Painter {
  const svg = svgBox(W, HT, label, 'book-mapneck'); svg.setAttribute('tabindex', '0'); const edge = (s: number) => Array.from({ length: 9 }, (_, i): V3 => { const x = (END * (s > 0 ? 8 - i : i)) / 8; return [x, s * half(x), 0]; }), board: V3[] = [...OUTLINE.map(([x, y]): V3 => [x, y, x < -30 ? -8 : 0]), ...edge(1).reverse(), ...edge(-1).reverse()];
  return { el: svg, fine: false, stale() {}, free() {}, draw(s, v) {
    const P = (p: V3) => seen(p, v), pts = (ps: V3[]) => ps.map(p => { const q = P(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' '), line = (a: V3, b: V3, cls: string) => { const [p, q] = [P(a), P(b)]; return S('line', { class: cls, x1: p.x.toFixed(1), y1: p.y.toFixed(1), x2: q.x.toFixed(1), y2: q.y.toFixed(1) }); }, N = (x: number, y: number, z: number) => toScene([x, y, z]);
    const neck = S('g', { class: 'mn-wood' }); neck.append(S('polygon', { points: pts(board.map(toScene)) })); for (let n = 0; wire(n) < END; n++) neck.append(line(N(wire(n), -half(wire(n)), 0), N(wire(n), half(wire(n)), 0), 'mn-wire')); for (let i = 0; i < 6; i++) { const [x, y] = postOf(i); neck.append(line(N(x, y, -3), N(0, lane(i, 0), 2), 'mn-string'), line(N(0, lane(i, 0), 2), N(END, lane(i, END), 3), 'mn-string')); }
    const far = (f: Face) => f.p.reduce((t, p) => t + P(p).deep, 0), face = (f: Face) => S('polygon', { class: `mn-t ${f.up ? 'up' : 'dn'}${f.kind ? ' mn-tape' : ''}${f.lit || f.kind === 2 ? ' lit' : ''}${(f.pale ?? 0) > 0.5 ? ' pale' : ''}`, points: pts(f.p), ...(f.name ? { 'data-chord': f.name } : {}), opacity: String(f.fade ?? 1) });
    const sheet = s.faces.filter(f => f.kind === 0).map(face), tape = s.faces.filter(f => f.kind).sort((a, b) => far(b) - far(a)).map(face), marks = [...s.marks].sort((a, b) => P(b.p).deep - P(a.p).deep).map(m => { const q = P(m.p), r = m.size * q.mm, lie = laid(m, v), e = S('g', { class: `mn-${m.kind === 'note' ? 'n' : m.kind === 'chord' ? 'c' : 'post'}${m.state ? ` ${m.state}` : ''}${m.down ? ' dn' : ''}`, 'data-n': m.name, opacity: String(m.alpha ?? 1), transform: `matrix(${lie.map(x => x.toFixed(3)).join(' ')} ${q.x.toFixed(1)} ${q.y.toFixed(1)})` }); if (m.kind === 'note') e.append(S('circle', { r: r.toFixed(1) })); e.append(S('text', { y: 4, 'font-size': (r * 1.1).toFixed(1) }, m.name)); return e; });
    svg.replaceChildren(...sheet, neck, ...tape, ...s.bars.map(({ a, b, up }) => line(a, b, `mn-bar ${up ? 'up' : 'dn'}`)), ...s.arrows.map(({ ps }) => S('polyline', { class: 'mn-arrow', points: pts(ps) })), ...marks, ...s.arrows.map(({ ps, out }) => S('polygon', { class: 'mn-head', points: pts(arrowParts(ps, out).head) }))); } };
}
export const neckPainter = (label: string): Painter => glPainter(label) ?? plainPainter(label);
