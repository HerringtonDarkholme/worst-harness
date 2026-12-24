// The blocks: cast glass, an exact rounded shape for every piece. The ray is bent, reflected inside and coloured by the way it goes; a light stands in the heart of each piece.
//   block(renderer, look, cells, size)   one piece: a mesh, its uniforms are in .u      turn, bag   shapes of our own, 3 to 5 squares      KIND   the colour says which kind of tool it is
import * as THREE from "three";
const S = { line: [[0, 0], [1, 0], [2, 0]], corner: [[0, 0], [1, 0], [0, 1]], square: [[0, 0], [1, 0], [0, 1], [1, 1]], hook: [[0, 0], [1, 0], [2, 0], [2, 1]], hook2: [[0, 0], [1, 0], [2, 0], [0, 1]], tee: [[0, 0], [1, 0], [2, 0], [1, 1]], stairs: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], gate: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], nose: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], bend: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], cross: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], post: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], step: [[0, 0], [1, 0], [1, 1], [2, 1]] };
export const SHAPES = S;
export const KIND = { read: "#2f8fe8", search: "#12b59a", edit: "#f59a1b", bash: "#ef4a3c", web: "#7a5bf0", agent: "#e84fa0", skill: "#9ac42c", words: "#f3ead6", straw: "#f1ebc6", rose: "#f0c4c8", ice: "#bcd8ee", mint: "#bde8d2", violet: "#d3c8f2", grey: "#6b6e75" };
/** Three shades of every colour: two pieces of one kind that touch must still be two pieces */ const SHADES = { read: ["#2f8fe8", "#5cc4f2", "#2f56dc"], search: ["#12b59a", "#5cd68e", "#0a8c98"], edit: ["#f59a1b", "#f8cc45", "#e36a16"], bash: ["#ef4a3c", "#fb7f78", "#c4263f"], web: ["#7a5bf0", "#a98cf8", "#5633c4"], agent: ["#e84fa0", "#f590cb", "#b32c86"], skill: ["#9ac42c", "#c9e25a", "#63951c"] };
export const shades = (look) => SHADES[look] ?? [KIND[look]];
/** What a person wrote: clear glass with a breath of colour, much paler than any tool */ export const TINTS = ["straw", "rose", "ice", "mint", "violet"];
export const turn = (c, n) => { for (; n > 0; n--) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map((a) => a[0])), my = Math.min(...c.map((a) => a[1])); return c.map(([x, y]) => [x - mx, y - my]); };
/** A shuffled bag: everything once before anything comes again, and never the same twice in a row */
export const bag = (all, rnd = Math.random) => { let rest = [], last = null; return () => { if (!rest.length) { rest = [...all]; for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; } if (rest.length > 1 && rest.at(-1) === last) rest.unshift(rest.pop()); } return (last = rest.pop()); }; };
export const pieces = (rnd = Math.random) => { const next = bag(Object.keys(S), rnd); return () => turn(S[next()], Math.floor(rnd() * 4)); };
export const sizeOf = (c) => [Math.max(...c.map((a) => a[0])) + 1, Math.max(...c.map((a) => a[1])) + 1], maskOf = (c) => c.reduce((m, [a, b]) => m | (1 << (a + 4 * b)), 0);
const heart = (c) => { const mx = c.reduce((a, b) => a + b[0] + 0.5, 0) / c.length, my = c.reduce((a, b) => a + b[1] + 0.5, 0) / c.length, n = c.map(([x, y]) => [x + 0.5, y + 0.5]).sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; return new THREE.Vector2((n[0] + mx) / 2, (n[1] + my) / 2); };
const frag = /* glsl */ `
precision highp float; precision highp int; precision highp sampler3D; uniform sampler2D uSd, uDc; uniform sampler3D uHaze; uniform vec3 uSeed; uniform float uAlpha, uWhite, uTest; uniform vec2 uRes; uniform int uMask; uniform vec3 uCol, uCam; uniform vec2 uHeart; uniform float uGlow, uDens; uniform mat4 projectionMatrix, modelViewMatrix; in vec3 vP; out vec4 o;
const float G = .022, R = .085, H = .5;
bool has(ivec2 c) { return c.x >= 0 && c.y >= 0 && c.x < 4 && c.y < 4 && ((uMask >> (c.x + 4 * c.y)) & 1) == 1; }
float bd(vec2 p, vec2 a, vec2 b) { vec2 q = max(max(a - p, p - b), 0.); return length(q); }
float sd2(vec2 p) { ivec2 c = ivec2(floor(p)); float w = 1e3, v = 1e3; float k = G + R;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 n = c + ivec2(i, j); vec2 f = vec2(n);
    if (has(n)) { vec2 a = f + vec2(has(n - ivec2(1, 0)) ? 0. : k, has(n - ivec2(0, 1)) ? 0. : k), b = f + 1. - vec2(has(n + ivec2(1, 0)) ? 0. : k, has(n + ivec2(0, 1)) ? 0. : k); w = min(w, bd(p, a, b)); }
    else v = min(v, bd(p, f, f + 1.)); }
  return w > 0. ? min(w, .5) - R : -max(R, v - G); }
float sq(vec3 p) { vec2 l = abs(fract(p.xy + .5) - .5); float g = .045 * (exp(-l.x * l.x / .0022) + exp(-l.y * l.y / .0022)); vec2 m = fract(p.xy) - .5; float dish = -.05 * exp(-dot(m, m) * 7.);
  vec2 q = vec2(texture(uSd, (p.xy + .25) / 4.5).r + R, abs(p.z) - (H - g + dish) + R); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - R; }
float sd(vec3 p) { vec2 l = abs(fract(p.xy + .5) - .5); float g = .045 * (exp(-l.x * l.x / .0022) + exp(-l.y * l.y / .0022)); vec2 m = fract(p.xy) - .5; float dish = -.05 * exp(-dot(m, m) * 7.);
  vec2 q = vec2(sd2(p.xy) + R, abs(p.z) - (H - g + dish) + R); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - R; }
vec3 nrm(vec3 p) { vec2 e = vec2(.0035, -.0035); return normalize(e.xyy * sd(p + e.xyy) + e.yyx * sd(p + e.yyx) + e.yxy * sd(p + e.yxy) + e.xxx * sd(p + e.xxx)); }
float box(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1. - smoothstep(b - s, b + s, v)); }
vec3 env(vec3 d) { vec3 c = vec3(.012, .014, .02) + .03 * smoothstep(-.2, 1., d.y); // a dark room with one long lamp above and a tall dim window behind the viewer
  if (d.y > .02) { vec2 q = d.xz / d.y; c += vec3(3.4, 3.1, 2.7) * box(q.x, -1.6, 1.5, .12) * box(q.y, .1, .75, .08); }
  if (d.z > .02) { vec2 q = d.xy / d.z; c += vec3(.75, .85, 1.1) * box(q.x, -.62, -.2, .03) * box(q.y, .12, .75, .03) + vec3(.05, .055, .07); } return c; }
float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(uHaze, (i + f + .5) / 32.).r; }
// one light in the heart of a piece, a haze that is not the same everywhere
float core(vec3 p) { vec2 m = p.xy - uHeart; float a = dot(m, m) + p.z * p.z * 1.6; float c = cloud(p * 3.1 + uSeed); return (1.5 / (1. + a * 3.2) + .2) * (.55 + .9 * c * c); }
void main() { vec3 rd = normalize(vP - uCam), p = vP; float t = 0.; bool hit = false; vec3 ro = p - rd * .02;
  for (int i = 0; i < 70; i++) { p = ro + rd * t; float d = sq(p); if (d < .0012) { hit = true; break; } t += d * .9; if (t > 8.) break; }
  if (!hit) discard; vec3 body = mix(uCol, vec3(1., .93, .8), uWhite); vec4 cl = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_FragDepth = .5 * cl.z / cl.w + .5; if (uTest > .5 && gl_FragDepth > texture(uDc, gl_FragCoord.xy / uRes).r + .00002) discard;
  vec3 n = nrm(p); float c = clamp(dot(-rd, n), 0., 1.), F = .04 + .96 * pow(1. - c, 5.); vec3 L = vec3(0.), T = vec3(1.), sig = -log(clamp(body, .015, .985)) * uDens, d = refract(rd, n, 1. / 1.5), q = p - n * .012;
  vec3 hot = mix(body, vec3(1.), .22);
  for (int b = 0; b < 5; b++) { float s = 0.; for (int i = 0; i < 26; i++) { float w = -sq(q + d * s); if (w < .003) break; s += max(w * .92, .004); }
    for (int i = 0; i < 6; i++) { float u = (float(i) + .5) / 6. * s; vec3 x = q + d * u; float k = core(x); L += T * exp(-sig * u) * mix(body, hot, smoothstep(.5, 1.3, k)) * k * uGlow * s / 6.; }
    T *= exp(-sig * s); q += d * s; vec3 m = nrm(q); vec3 r = refract(d, -m, 1.5); float f = 1.;
    if (dot(r, r) > .1) { float cc = clamp(dot(r, m), 0., 1.); f = .04 + .96 * pow(1. - cc, 5.); vec3 e = env(r); L += T * (1. - f) * e; }
    T *= f; if (f < .06) break; d = reflect(d, m); q -= m * .012; }
  L += T * body * uGlow * .3; o = vec4((L * (1. - F) + env(reflect(rd, n)) * F) * uAlpha, uAlpha); }`;
const vert = "out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
const edge = /* glsl */ `precision highp float; precision highp int; uniform int uMask; out vec4 o;
const float G = .022, R = .085, H = .5;
bool has(ivec2 c) { return c.x >= 0 && c.y >= 0 && c.x < 4 && c.y < 4 && ((uMask >> (c.x + 4 * c.y)) & 1) == 1; }
float bd(vec2 p, vec2 a, vec2 b) { vec2 q = max(max(a - p, p - b), 0.); return length(q); }
float sd2(vec2 p) { ivec2 c = ivec2(floor(p)); float w = 1e3, v = 1e3; float k = G + R;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 n = c + ivec2(i, j); vec2 f = vec2(n);
    if (has(n)) { vec2 a = f + vec2(has(n - ivec2(1, 0)) ? 0. : k, has(n - ivec2(0, 1)) ? 0. : k), b = f + 1. - vec2(has(n + ivec2(1, 0)) ? 0. : k, has(n + ivec2(0, 1)) ? 0. : k); w = min(w, bd(p, a, b)); }
    else v = min(v, bd(p, f, f + 1.)); }
  return w > 0. ? min(w, .5) - R : -max(R, v - G); }
void main() { o = vec4(sd2(gl_FragCoord.xy / 288. * 4.5 - .25), 0., 0., 1.); }`;
/** The rounded outline of each shape lies in a small table, the haze in a small cube of numbers. Both belong to one renderer. */
export function createGlass(r) {
  const tables = new Map(), n = 32, d = new Uint16Array(n ** 3), lat = new Float32Array(n ** 3); let s = 1234; for (let i = 0; i < d.length; i++) { s = (s * 48271) % 2147483647; lat[i] = s / 2147483647; d[i] = THREE.DataUtils.toHalfFloat(lat[i]); }
  const haze = new THREE.Data3DTexture(d, n, n, n); haze.format = THREE.RedFormat; haze.type = THREE.HalfFloatType; haze.minFilter = haze.magFilter = THREE.LinearFilter; haze.wrapS = haze.wrapT = haze.wrapR = THREE.RepeatWrapping; haze.needsUpdate = true;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uMask: { value: 0 } }, vertexShader: "in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: edge, depthTest: false })), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const outline = (mask) => { let t = tables.get(mask); if (t) return t.texture; t = new THREE.WebGLRenderTarget(288, 288, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false }); tables.set(mask, t); quad.material.uniforms.uMask.value = mask; const was = r.getRenderTarget(); r.setRenderTarget(t); r.render(qs, qc); r.setRenderTarget(was); return t.texture; };
  const base = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: true });
  // a place in the haze where the heart of the piece is clear and bright
  const at = (x, y, z) => lat[(((x % 32) + 32) % 32) + 32 * ((((y % 32) + 32) % 32) + 32 * (((z % 32) + 32) % 32))], rnd = () => Math.random() * 30, clear = (h) => { let top; for (let k = 0; k < 24; k++) { const v = new THREE.Vector3(rnd(), rnd(), rnd()), X = Math.floor(h.x * 3.1 + v.x), Y = Math.floor(h.y * 3.1 + v.y), Z = Math.floor(v.z); let s = 0; for (let i = 0; i < 8; i++) s += at(X + (i & 1), Y + ((i >> 1) & 1), Z + (i >> 2)); if (!top || s > top.s) top = { s, v }; } return top.v; };
  return {
    /** look: a word of KIND. cells: [[x, y] …]. size: of one square, in the room */
    block(look, cells, size, { heartAt, seed, bright = false, shade = 0 } = {}) {
      const [w, h] = sizeOf(cells), col = new THREE.Color(shades(look)[shade] ?? KIND[look]), pale = look === "words" || TINTS.includes(look), hh = heartAt ?? heart(cells), v = (value) => ({ value });
      const u = { uMask: v(maskOf(cells)), uSd: v(outline(maskOf(cells))), uHaze: v(haze), uDc: v(null), uRes: v(new THREE.Vector2(1, 1)), uTest: v(0), uSeed: v(seed ?? (bright ? clear(hh) : new THREE.Vector3(rnd(), rnd(), rnd()))), uAlpha: v(1), uWhite: v(0), uCol: v(new THREE.Vector3(col.r, col.g, col.b)), uCam: v(new THREE.Vector3()), uGlow: v(1), uDens: v(pale ? 0.5 : 1), uHeart: v(hh) };
      const mat = base.clone(); mat.uniforms = u; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1).translate(w / 2, h / 2, 0), mat); m.scale.setScalar(size); m.frustumCulled = false;
      m.onBeforeRender = (r, sc, cam) => { m.worldToLocal(u.uCam.value.setFromMatrixPosition(cam.matrixWorld)); mat.uniformsNeedUpdate = true; };
      return Object.assign(m, { u, cells, look, shade, pale, col, size, w, h, drop() { m.geometry.dispose(); mat.dispose(); } });
    },
    warm() { for (const c of Object.values(S)) for (let n = 0; n < 4; n++) outline(maskOf(turn(c, n))); }, dispose() { for (const t of tables.values()) t.dispose(); haze.dispose(); quad.geometry.dispose(); quad.material.dispose(); base.dispose(); },
  };
}
// ---------------------------------------------------------------- where a piece comes to rest
const tops = (g, W, H) => Array.from({ length: W }, (_, x) => { let t = 0; for (let y = 0; y < H + 6; y++) if (g[y]?.[x]) t = y + 1; return t; });
/** The mean height of what lies in a well, in rows */ export const level = (g, W, H) => tops(g, W, H).reduce((a, b) => a + b, 0) / W;
/** The best place for a shape: low, even, without holes. No row gets quite full, because a full row means that the context is being compacted. avoid: columns where another one is falling. even: how much a level stack counts */
export function place(g, W, H, cells, { avoid = [], rnd = Math.random, even = 0.5 } = {}) {
  const now = tops(g, W, H); let b = null;
  for (let n = 0; n < 4; n++) { const c = turn(cells, n), [w] = sizeOf(c); for (let x = 0; x + w <= W; x++) {
    const free = (y) => c.every(([a, q]) => y + q >= 0 && !g[y + q]?.[x + a]); let y = H + 1; while (free(y - 1)) y--; let holes = 0, full = 0, meet = 0;
    for (const [a, q] of c) { for (let k = y + q - 1; k >= 0 && !g[k][x + a] && !c.some(([p, z]) => p === a && z + y === k); k--) holes++; if (avoid.includes(x + a)) meet++; }
    for (let k = y; k < y + 4; k++) if ((g[k] ?? []).filter(Boolean).length + c.filter(([, q]) => q + y === k).length === W) full++;
    const nh = [...now]; for (const [a, q] of c) nh[x + a] = Math.max(nh[x + a], y + q + 1); const mean = nh.reduce((p, q) => p + q, 0) / W, sc = nh.reduce((p, q) => p + (q - mean) ** 2, 0) * even + holes * 2.2 + full * 999 /* never, as long as there is any other place */ + meet * 9 + Math.max(0, y + sizeOf(c)[1] - H) * 12 /* nothing comes to rest above the rim, before the goal, when there is room below */ + rnd() * 0.6; if (!b || sc < b.sc) b = { sc, c, x, y };
  } }
  return b;
}
