// The neck of neckShape.ts, a sheet of the map's triangles, and names, drawn together in space (tape-on-neck, F394): with WebGL 2 by hand, no library, the
// wood made by noise, a key light that throws shadows, lacquer and metal that mirror a pale room; where there is no WebGL, in plain lines.
// A point of the scene is in millimeters about the pivot, as the reader sees it at rest: x right, y up, z toward them. `turned` is the reader's turning.
import { S } from '../../view/svg';
import { END, OUTLINE, SHAFT, half, lane, neckMesh, pastTuner, postOf, wire, type V3 } from './neckShape';
import { svgBox } from './kit';

export const W = 560, HT = 476;                            // (the picture's own units, as the flat figures')
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
/** the resting view: from over the fretboard, turned toward the headstock, so that all of it is seen and the strings run across */
const FOCAL = 1095, CX = 287, CY = 308, PIVOT: V3 = [0, 0, -8], NEAR = 60, FAR = 1600, rad = (d: number) => (d * Math.PI) / 180;
const REST = (() => { const yaw = rad(45), tilt = rad(20), roll = rad(-58), back: V3 = [Math.sin(yaw), -Math.cos(yaw) * Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)], r = unit(cross(back.map(x => -x) as V3, [0, 0, 1])), u = cross(r, back.map(x => -x) as V3), c = Math.cos(roll), s = Math.sin(roll), eye = [20 + 380 * back[0], 380 * back[1], 380 * back[2]];
  const rows = [r.map((x, k) => x * c + u[k] * s), u.map((x, k) => x * c - r[k] * s), back] as V3[]; return { rows, off: rows.map(q => dot(q, PIVOT.map((x, k) => x - eye[k]))) as V3 }; })();
/** a point of the neck, in the scene; a direction of it */
export const toScene = (p: V3): V3 => { const d = [p[0] - PIVOT[0], p[1] - PIVOT[1], p[2] - PIVOT[2]]; return [dot(REST.rows[0], d), dot(REST.rows[1], d), dot(REST.rows[2], d)]; };
/** a point of the picture at rest, `deep` millimeters from the eye, in the scene; and how many millimeters one unit is there */
export const MAP_DEEP = 400, MM = MAP_DEEP / FOCAL;
export const onPage = (x: number, y: number): V3 => [(x - CX) * MM - REST.off[0], (CY - y) * MM - REST.off[1], -MAP_DEEP - REST.off[2]];

export interface View { yaw: number; pitch: number }
const spin = (v: View): V3[] => { const a = Math.cos(v.yaw), b = Math.sin(v.yaw), c = Math.cos(v.pitch), d = Math.sin(v.pitch); return [[a, 0, b], [d * b, c, -d * a], [-c * b, d, c * a]]; };
/** the eye's place from the pivot: farther off, and the pivot nearer the middle, the more it is turned, so that the near end of the neck stays in the picture */
const offset = (v: View): V3 => { const q = Math.min(1, Math.acos(Math.cos(v.yaw) * Math.cos(v.pitch)) / 0.85), k = q * q * (3 - 2 * q); return [REST.off[0] * (1 - k) + 34 * k * Math.cos(v.yaw), REST.off[1] * (1 - 0.65 * k), REST.off[2] - 270 * k]; };
/** a point of the scene on the picture, in its units, its depth from the eye, and how large a millimeter is there */
export function seen(p: V3, v: View): { x: number; y: number; deep: number; mm: number } { const m = spin(v), o = offset(v), z = -(dot(m[2], p) + o[2]), mm = FOCAL / z; return { x: CX + mm * (dot(m[0], p) + o[0]), y: CY - mm * (dot(m[1], p) + o[1]), deep: z, mm }; }

/** a triangle of the map: its corners opposite its 5th, its major 3rd and its minor 3rd; which part of a larger one it is (k: that one's weights at the corners); */
export interface Face { p: [V3, V3, V3]; k?: [V3, V3, V3]; up: boolean; /** 0 the map, 1 a strip of tape, 2 a chord's shape lit on the neck */ kind: 0 | 1 | 2; lit?: boolean; name?: string; /** pale: outside the key's own part, as on the app's map; rim: its 5th is the map's own top or bottom edge, drawn in green as the torus has it */ pale?: boolean; rim?: boolean;
  /** how far along the strip each corner is, and up it; the strip is torn off at lo and hi */ tear?: { i: V3; b: V3; lo: number; hi: number }; fade?: number }
export interface Mark { p: V3; name: string; /** a note's disc, a chord's name, a string's letter */ kind: 'note' | 'chord' | 'string'; size: number; state?: 'tone' | 'root' | 'other'; alpha?: number; pull: number }
export interface Scene { faces: Face[]; marks: Mark[]; bars: [V3, V3][]; /** how far the buttons of strings 1 and 2 are turned */ peg: number; /** how dark the shadow of the strip on its way is */ shade: number }
export interface Painter { el: HTMLElement | SVGElement; /** whether it can show a strip bent, and torn */ fine: boolean; draw(s: Scene, v: View): void; stale(): void; free(): void }

const LENS = `uniform mat3 spin; uniform vec3 off;
vec4 lens(vec3 v) { vec3 c = v + off; float w = -c.z; return vec4(${(2 * CX / W - 1).toFixed(6)} * w + ${(2 * FOCAL / W).toFixed(6)} * c.x, ${(1 - 2 * CY / HT).toFixed(6)} * w + ${(2 * FOCAL / HT).toFixed(6)} * c.y, (w * ${FAR + NEAR}. - ${2 * FAR * NEAR}.) / ${FAR - NEAR}., w); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DShadow;`;
// the room: pale above, dim below, and three soft boxes; `soft` blurs their edges
const ROOM = `uniform vec3 up, box[9]; const vec3 SIZE[3] = vec3[3](vec3(.62, .36, 3.1), vec3(.5, .28, 1.5), vec3(.3, .4, 1.6)); const vec3 TINT[3] = vec3[3](vec3(1., .975, .93), vec3(.95, .98, 1.), vec3(1.));
vec3 room(vec3 d) { return mix(vec3(.30, .27, .24), vec3(.80, .81, .83), smoothstep(-.5, .9, dot(d, up))) * .62; }
vec3 mirror(vec3 d, float soft) { vec3 c = room(d); for (int i = 0; i < 3; i++) { float z = dot(d, box[i * 3]); if (z <= .01) continue; vec2 q = abs(vec2(dot(d, box[i * 3 + 1]), dot(d, box[i * 3 + 2])) / z); vec2 m = 1. - smoothstep(SIZE[i].xy - soft, SIZE[i].xy + soft, q); c += TINT[i] * SIZE[i].z * m.x * m.y; } return c; }
vec3 screen(vec3 c) { c = mix(c, .6 + .4 * (1. - exp(-(c - .6) / .4)), step(.6, c)); return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
const SOLID_V = `${HEAD}
in vec3 at, nor; in vec2 tag; uniform mat3 model; uniform vec3 pivot, shaft, pegs[2]; uniform float peg; uniform mat3 light; uniform vec3 mid, reach; uniform bool dark; ${LENS}
out vec3 pos, nrm, view, sun; flat out int mat_;
vec3 about(vec3 p, float a) { return p * cos(a) + cross(shaft, p) * sin(a) + shaft * dot(shaft, p) * (1. - cos(a)); }
void main() { vec3 p = at, n = nor; int part = int(tag.y + .5); if (part == 1 || part == 2) { vec3 c = pegs[part - 1]; p = c + about(p - c, peg); n = about(n, peg); }
  pos = p; nrm = n; mat_ = int(tag.x + .5); sun = (p + (dark ? 0. : .35) * n - mid) * light / reach; if (dark) { gl_Position = vec4(sun, 1.); return; } view = spin * model * (p - pivot); gl_Position = lens(view); }`;
const SOLID_F = `${HEAD}
in vec3 pos, nrm, view, sun; flat in int mat_; uniform bool dark; uniform mat3 model; uniform mat3 spin; uniform vec3 off; uniform sampler2D wood; uniform sampler2DShadow shadeA, shadeB; uniform float shade; out vec4 color; ${ROOM}
float lit(sampler2DShadow s, vec3 q, float w) { float t = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) t += texture(s, vec3(q.xy + vec2(i, j) * vec2(w, 2. * w), q.z)); return t / 9.; }
void main() { if (dark) { color = vec4(1.); return; }
  vec3 n = normalize(spin * model * nrm), e = normalize(-(view + off)); if (dot(n, e) < 0.) n = normalize(n - 1.02 * dot(n, e) * e);
  vec3 q = sun * .5 + .5; q.z -= .0016; float sh = lit(shadeA, q, .0007) * (shade > 0. ? mix(1., lit(shadeB, q, .004), shade) : 1.), nv = max(dot(n, e), .02), f = pow(1. - nv, 5.);
  bool metal = mat_ >= 1 && mat_ <= 3; vec3 base = vec3(.8, .74, .58); float gloss = .05;
  if (mat_ == 0) { vec3 w = texture(wood, vec2((pos.x + 200.) / 440., (pos.y - pos.z * .9 + 50.) / 130.)).rgb; base = w * w * vec3(.97, .88, .74); gloss = .03; } else if (mat_ == 5) { base = vec3(.012); gloss = .25; }
  vec3 r = reflect(-e, n), c;
  if (metal) { vec3 f0 = mat_ == 1 ? vec3(.77, .765, .75) : mat_ == 2 ? vec3(.76, .74, .7) : vec3(.62, .6, .56); vec3 m = mirror(r, mat_ == 1 ? .1 : mat_ == 2 ? .05 : .3) * 1.1 + .1; float down = smoothstep(.1, -.35, dot(r, normalize(up))) * step(-9., pos.z); m = mix(m, vec3(.42, .25, .1), down * .75); c = m * mix(f0, vec3(1.), f) * mix(.55, 1., sh); }
  else { vec3 d = room(n) * mix(.8, 1., sh); for (int i = 0; i < 3; i++) d += TINT[i] * (i == 0 ? .88 * sh : i == 1 ? .27 : .24) * max(dot(n, box[i * 3]), 0.); float k = .045 + .955 * f; c = base * d * (1. - k) + mirror(r, gloss + .04) * k * mix(.35, 1., sh); }
  color = vec4(screen(c), 1.); }`;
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
in vec3 at, k; in vec4 tear; in vec4 tag; uniform bool dark; uniform mat3 model; uniform vec3 pivot; uniform mat3 light; uniform vec3 mid, reach; ${LENS}
out vec3 w, view; out vec4 torn; out vec4 what;
void main() { w = k; torn = tear; what = tag; if (dark) { gl_Position = vec4((at * model + pivot - mid) * light / reach, 1.); return; } view = spin * at; gl_Position = lens(view); }`;
const FACE_F = `${HEAD}
in vec3 w, view; in vec4 torn; in vec4 what; uniform bool dark; uniform vec3 off, ink, paper, accent, major, minor_, pick; uniform float thick; out vec4 color; ${ROOM}
void main() { float zig = .075 * (abs(fract(torn.y * 4.) - .5) * 4. - 1.), lo = torn.x - torn.z - zig, hi = torn.w - zig - torn.x; if (lo < 0. || hi < 0.) discard; if (dark) { color = vec4(1.); return; }
  vec3 d = w / max(fwidth(w), 1e-6), on = 1. - smoothstep(thick - .6, thick + .6, d); on.z *= smoothstep(.25, .45, abs(fract(w.x / max(w.x + w.y, 1e-4) * 9.) - .5) * 2.); float line = clamp(max(on.x, max(on.y, on.z)), 0., 1.);
  bool tape = what.z > .5; bool chosen = mod(what.y, 2.) > .5; vec3 c = mix(paper, what.x > .5 ? major : minor_, what.y > 3.5 ? .42 : 1.); float a = tape ? .8 : 1.; if (chosen) { c = tape ? pick : mix(paper, pick, .55); a = tape ? .5 : 1.; line *= tape ? 0. : 1.; }
  if (tape && !chosen) { vec3 n = normalize(cross(dFdx(view), dFdy(view))), e = normalize(-(view + off)); if (dot(n, e) < 0.) n = -n; vec3 m = mirror(reflect(-e, n), .25); c *= .86 + .16 * max(dot(n, box[0]), 0.); float g = .05 + .5 * pow(1. - max(dot(n, e), 0.), 4.); c += clamp(screen(m) - .55, 0., 1.) * g * 1.6; float rim = 1. - smoothstep(.0, .07, min(lo, hi)); c = mix(c, vec3(1.), rim * .8); a = mix(a, .95, rim * .6); }
  c = mix(c, mix(paper, ink, .8), line * .9); if (mod(what.y, 4.) > 1.5) { float rim = 1. - smoothstep(thick * 3.2 - .6, thick * 3.2 + .6, d.x); c = mix(c, accent, rim * .75); } a = mix(a, 1., line * .8) * what.w; if (a < .02) discard; color = vec4(c * a, a); }`;
const MARK_V = `${HEAD}
in vec2 q; in vec4 at, cell; in vec2 tag; uniform float cells; ${LENS}
out vec2 uv; flat out vec2 what;
void main() { vec3 v = spin * at.xyz, e = -(v + off); v += normalize(e) * cell.w + vec3(q * at.w, 0.); uv = (cell.xy + vec2(q.x * .5 + .5, .5 - q.y * .5)) / cells; what = tag; gl_Position = lens(v); }`;
const MARK_F = `${HEAD}
in vec2 uv; flat in vec2 what; out vec4 color; uniform sampler2D names; uniform vec3 paper, ink, pick, onAccent;
void main() { vec4 t = texture(names, uv); int s = int(what.x + .5); vec3 disc = s == 2 ? pick : paper, mark = s == 2 ? onAccent : s == 3 ? vec3(.702, .149, .118) : ink; float ring = t.b; vec3 c = mix(disc, mark, t.r / max(max(t.r, t.g), .001)); if (s == 1 || s == 2) c = mix(c, pick, ring); float a = max(t.r, max(t.g, (s == 1 || s == 2) ? ring : 0.)) * what.y; if (a < .01) discard; color = vec4(c * a, a); }`;
const BAR_V = `${HEAD}
in vec3 at; ${LENS}
void main() { gl_Position = lens(at); }`;
const BAR_F = `${HEAD}
uniform vec3 pick; out vec4 color; void main() { color = vec4(pick, 1.); }`;

const INK = { accent: '--accent', paper: '--map-bg', ink: '--map-ink', major: '--maj-soft', minor_: '--min-soft', pick: '--mv-from', onAccent: '--on-ink' } as const;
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
    const neck = vao(() => { const b = list(solid.p, [['at', 3], ['nor', 3], ['tag', 2]]); g.bufferData(g.ARRAY_BUFFER, mesh!.data, g.STATIC_DRAW); return b; }), faces = vao(() => list(face.p, [['at', 3], ['k', 3], ['tear', 4], ['tag', 4]])), bars = vao(() => list(bar.p, [['at', 3]])), quad = new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]);
    const marks = vao(() => { list(mark.p, [['q', 2]]); g.bufferData(g.ARRAY_BUFFER, quad.map(x => 2 * x - 1), g.STATIC_DRAW); return list(mark.p, [['at', 4], ['cell', 4], ['tag', 2]], 1); }), sheet = vao(() => { const b = list(wood.p, [['q', 2]]); g.bufferData(g.ARRAY_BUFFER, quad, g.STATIC_DRAW); return b; });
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
    kit ??= build(); colors ??= read(); const k = kit, m = spin(v), o = offset(v), turn = columns(m), model = columns(REST.rows);
    // the light, in the neck's own space, turned with the reader's turning
    const lv = BOXES.slice(0, 3), ls = [0, 1, 2].map(i => m[0][i] * lv[0] + m[1][i] * lv[1] + m[2][i] * lv[2]), L = unit([0, 1, 2].map(i => REST.rows[0][i] * ls[0] + REST.rows[1][i] * ls[1] + REST.rows[2][i] * ls[2]) as V3), A = unit(([1, 0, 0] as V3).map((x, i) => x - L[i] * L[0]) as V3), B = cross(L, A), light = [...A, ...B, ...L];
    const all = (p: typeof k.solid) => { g.useProgram(p.p); g.uniformMatrix3fv(p.u('spin'), false, turn); g.uniform3fv(p.u('off'), o); g.uniformMatrix3fv(p.u('model'), false, model); g.uniform3fv(p.u('pivot'), PIVOT); g.uniformMatrix3fv(p.u('light'), false, light); g.uniform3f(p.u('mid'), 20, 0, -5); g.uniform3f(p.u('reach'), 250, 100, -260); g.uniform3fv(p.u('up'), REST.rows.map(r => r[2])); g.uniform3fv(p.u('box'), BOXES); for (const [n, c] of Object.entries(colors!)) if (p.u(n)) g.uniform3fv(p.u(n), c); };
    const corners: number[] = [], split = [0, 0, 0]; for (const kind of [0, 1, 2] as const) { for (const f of s.faces) if (f.kind === kind) for (let i = 0; i < 3; i++) { const t = f.tear; corners.push(...f.p[i], ...(f.k ? f.k[i] : i === 0 ? [1, 0, 0] : i === 1 ? [0, 1, 0] : [0, 0, 1]), t ? t.i[i] : 0, t ? t.b[i] : 0, t ? t.lo : -9, t ? t.hi : 9, f.up ? 1 : 0, (f.lit || kind === 2 ? 1 : 0) + (f.rim ? 2 : 0) + (f.pale ? 4 : 0), kind ? 1 : 0, f.fade ?? 1); } split[kind] = corners.length / 14; }
    g.bindBuffer(g.ARRAY_BUFFER, k.faces.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(corners), g.DYNAMIC_DRAW);
    // shadows: the neck's on itself, and the strips' on the neck
    all(k.solid); g.uniform3fv(k.solid.u('shaft'), SHAFT); g.uniform3fv(k.solid.u('pegs'), [...pastTuner(0, 28), ...pastTuner(1, 28)]); g.uniform1f(k.solid.u('peg'), s.peg); g.uniform1i(k.solid.u('dark'), 1); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.BLEND); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, null);
    const key = `${v.yaw}|${v.pitch}|${s.peg}`; if (k.cast.key !== key) { k.cast.key = key; g.bindFramebuffer(g.FRAMEBUFFER, k.cast.f); g.viewport(0, 0, k.cast.w, k.cast.h); g.clear(g.DEPTH_BUFFER_BIT); g.bindVertexArray(k.neck.v); g.drawArrays(g.TRIANGLES, 0, mesh!.corners); }      // (the neck's own, only when something of it has turned)
    g.bindFramebuffer(g.FRAMEBUFFER, k.cast2.f); g.viewport(0, 0, k.cast2.w, k.cast2.h); g.clear(g.DEPTH_BUFFER_BIT); all(k.face); g.uniform1i(k.face.u('dark'), 1); g.bindVertexArray(k.faces.v); if (s.shade) g.drawArrays(g.TRIANGLES, split[0], split[1] - split[0]);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.useProgram(k.solid.p); g.uniform1i(k.solid.u('dark'), 0); g.uniform1f(k.solid.u('shade'), s.shade); [k.grain, k.cast.t, k.cast2.t].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.bindVertexArray(k.neck.v); g.drawArrays(g.TRIANGLES, 0, mesh!.corners);
    g.useProgram(k.face.p); g.uniform1i(k.face.u('dark'), 0); g.uniform1f(k.face.u('thick'), 0.62 * ratio); g.bindVertexArray(k.faces.v); g.drawArrays(g.TRIANGLES, 0, split[0]); g.depthMask(false); g.drawArrays(g.TRIANGLES, split[0], split[2] - split[0]);
    // the lines of a chord's shape, always broadside to the reader
    const look = (p: V3): V3 => { const q: V3 = [dot(m[0], p), dot(m[1], p), dot(m[2], p)], e = unit([-q[0] - o[0], -q[1] - o[1], -q[2] - o[2]]); return [q[0] + e[0] * 4, q[1] + e[1] * 4, q[2] + e[2] * 4]; }, ribbon = s.bars.flatMap(([a, b]) => { const [p, q] = [look(a), look(b)], n = unit(cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [-p[0] - o[0], -p[1] - o[1], -p[2] - o[2]])), z = (c: V3, j: number) => c.map((x, i) => x + n[i] * j * 0.95); return [z(p, 1), z(p, -1), z(q, 1), z(p, -1), z(q, -1), z(q, 1)].flat(); });
    if (ribbon.length) { all(k.bar); g.bindVertexArray(k.bars.v); g.bindBuffer(g.ARRAY_BUFFER, k.bars.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(ribbon), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, ribbon.length / 3); }
    // the names, the farthest first
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, k.page); if (k.names.take(s.marks)) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, k.names.pic); k.sharp(); }
    const order = s.marks.map(q => [dot(m[2], q.p), q] as const).sort((a, b) => a[0] - b[0]), list = order.flatMap(([, q]) => [...q.p, q.size * HALF[q.kind], ...k.names.of(q), 0, q.pull, q.state === 'tone' ? 1 : q.state === 'root' ? 2 : q.state === 'other' ? 3 : 0, q.alpha ?? 1]);
    all(k.mark); g.uniform1i(k.mark.u('names'), 3); g.uniform1f(k.mark.u('cells'), COLS); g.bindVertexArray(k.marks.v); g.bindBuffer(g.ARRAY_BUFFER, k.marks.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(list), g.DYNAMIC_DRAW); g.drawArraysInstanced(g.TRIANGLES, 0, 6, order.length); g.depthMask(true); g.bindVertexArray(null); g.activeTexture(g.TEXTURE0);
  };
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; }); el.addEventListener('webglcontextrestored', () => { if (last) draw(...last); });
  // (a browser keeps only some sixteen of these at once: one no longer on the page gives its place back)
  const lose = g.getExtension('WEBGL_lose_context');
  return { el, fine: true, draw, stale: () => { colors = null; if (g.isContextLost()) lose?.restoreContext(); }, free: () => { if (!g.isContextLost()) lose?.loseContext(); } };
}

/** the same scene in plain SVG, for a browser with no WebGL 2 */
function plainPainter(label: string): Painter {
  const svg = svgBox(W, HT, label, 'book-mapneck'); svg.setAttribute('tabindex', '0'); const edge = (s: number) => Array.from({ length: 9 }, (_, i): V3 => { const x = (END * (s > 0 ? 8 - i : i)) / 8; return [x, s * half(x), 0]; }), board: V3[] = [...OUTLINE.map(([x, y]): V3 => [x, y, x < -30 ? -8 : 0]), ...edge(1).reverse(), ...edge(-1).reverse()];
  return { el: svg, fine: false, stale() {}, free() {}, draw(s, v) {
    const P = (p: V3) => seen(p, v), pts = (ps: V3[]) => ps.map(p => { const q = P(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' '), line = (a: V3, b: V3, cls: string) => { const [p, q] = [P(a), P(b)]; return S('line', { class: cls, x1: p.x.toFixed(1), y1: p.y.toFixed(1), x2: q.x.toFixed(1), y2: q.y.toFixed(1) }); }, N = (x: number, y: number, z: number) => toScene([x, y, z]);
    const neck = S('g', { class: 'mn-wood' }); neck.append(S('polygon', { points: pts(board.map(toScene)) })); for (let n = 0; wire(n) < END; n++) neck.append(line(N(wire(n), -half(wire(n)), 0), N(wire(n), half(wire(n)), 0), 'mn-wire')); for (let i = 0; i < 6; i++) { const [x, y] = postOf(i); neck.append(line(N(x, y, -3), N(0, lane(i, 0), 2), 'mn-string'), line(N(0, lane(i, 0), 2), N(END, lane(i, END), 3), 'mn-string')); }
    const far = (f: Face) => f.p.reduce((t, p) => t + P(p).deep, 0), face = (f: Face) => S('polygon', { class: `mn-t ${f.up ? 'up' : 'dn'}${f.kind ? ' mn-tape' : ''}${f.lit || f.kind === 2 ? ' lit' : ''}${f.pale ? ' pale' : ''}`, points: pts(f.p), ...(f.name ? { 'data-chord': f.name } : {}), opacity: String(f.fade ?? 1) });
    const sheet = s.faces.filter(f => f.kind === 0).map(face), tape = s.faces.filter(f => f.kind).sort((a, b) => far(b) - far(a)).map(face), marks = [...s.marks].sort((a, b) => P(b.p).deep - P(a.p).deep).map(m => { const q = P(m.p), r = m.size * q.mm, e = S('g', { class: `mn-${m.kind === 'note' ? 'n' : m.kind === 'chord' ? 'c' : 'post'}${m.state ? ` ${m.state}` : ''}`, 'data-n': m.name, opacity: String(m.alpha ?? 1), transform: `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})` }); if (m.kind === 'note') e.append(S('circle', { r: r.toFixed(1) })); e.append(S('text', { y: 4, 'font-size': (r * 1.1).toFixed(1) }, m.name)); return e; });
    svg.replaceChildren(...sheet, neck, ...tape, ...s.bars.map(([a, b]) => line(a, b, 'mn-bar')), ...marks); } };
}
export const neckPainter = (label: string): Painter => glPainter(label) ?? plainPainter(label);
