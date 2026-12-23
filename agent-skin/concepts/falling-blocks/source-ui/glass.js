// Cast glass pieces: an exact rounded shape per piece, the ray is refracted, reflected inside and coloured by the way it goes
import * as THREE from "three";
// Shapes of our own, 3 to 5 squares. The colour says the kind of tool; every kind has a few shapes, and any turn of them
const S = { line: [[0, 0], [1, 0], [2, 0]], corner: [[0, 0], [1, 0], [0, 1]], square: [[0, 0], [1, 0], [0, 1], [1, 1]], hook: [[0, 0], [1, 0], [2, 0], [2, 1]], hook2: [[0, 0], [1, 0], [2, 0], [0, 1]], tee: [[0, 0], [1, 0], [2, 0], [1, 1]], stairs: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], gate: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], nose: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], bend: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], cross: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], post: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], step: [[0, 0], [1, 0], [1, 1], [2, 1]] };
export const SHAPES = S, KIND = { read: { v: [S.line, S.hook2, S.square], col: "#2f8fe8" }, search: { v: [S.corner, S.step], col: "#12b59a" }, edit: { v: [S.hook, S.bend, S.nose], col: "#f59a1b" }, bash: { v: [S.tee, S.cross, S.post], col: "#ef4a3c" },
  web: { v: [S.stairs, S.step], col: "#7a5bf0" }, agent: { v: [S.gate, S.nose], col: "#e84fa0" }, skill: { v: [S.nose, S.stairs, S.corner], col: "#9ac42c" }, words: { v: [S.square, S.corner, S.line, S.tee], col: "#f3ead6" } }; for (const k of Object.values(KIND)) k.c = k.v[0];
// What waits to be sent: clear glass with a breath of colour, much paler than any tool
export const TINTS = { straw: "#f1ebc6", rose: "#f0c4c8", ice: "#bcd8ee", mint: "#bde8d2", violet: "#d3c8f2" }, BAG = ["line", "corner", "square", "hook", "tee", "stairs", "gate"];
/** A shuffled bag: every shape once before one comes again, never the same twice in a row, turned by chance; the tint likewise */
export const bag = (rnd) => { const draw = (all) => { let rest = [], last = null; return () => { if (!rest.length) { rest = [...all]; for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; } if (rest.at(-1) === last) rest.unshift(rest.pop()); } return (last = rest.pop()); }; }, shape = draw(BAG), tint = draw(Object.keys(TINTS)); return () => { const s = shape(); return { shape: s, tint: tint(), c: turn(S[s], Math.floor(rnd() * 4)) }; }; };
export const turn = (c, n) => { for (; n > 0; n--) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map((a) => a[0])), my = Math.min(...c.map((a) => a[1])); return c.map(([x, y]) => [x - mx, y - my]); };
export const frag = /* glsl */`
precision highp float; precision highp int; uniform int uMask; uniform vec3 uCol, uCam, uAt; uniform vec2 uHeart; uniform sampler2D uOut; uniform float uSize; uniform float uGlow, uMode, uDens; uniform mat4 projectionMatrix, modelViewMatrix; in vec3 vP; out vec4 o;
const float G = .022, R = .085, H = .5;
bool has(ivec2 c) { return c.x >= 0 && c.y >= 0 && c.x < 4 && c.y < 4 && ((uMask >> (c.x + 4 * c.y)) & 1) == 1; }
float bd(vec2 p, vec2 a, vec2 b) { vec2 q = max(max(a - p, p - b), 0.); return length(q); }
float sd2(vec2 p) { ivec2 c = ivec2(floor(p)); float w = 1e3, v = 1e3; float k = G + R;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 n = c + ivec2(i, j); vec2 f = vec2(n);
    if (has(n)) { vec2 a = f + vec2(has(n - ivec2(1, 0)) ? 0. : k, has(n - ivec2(0, 1)) ? 0. : k), b = f + 1. - vec2(has(n + ivec2(1, 0)) ? 0. : k, has(n + ivec2(0, 1)) ? 0. : k); w = min(w, bd(p, a, b)); }
    else v = min(v, bd(p, f, f + 1.)); }
  return w > 0. ? min(w, .5) - R : -max(R, v - G); }
float sd(vec3 p) { vec2 l = abs(fract(p.xy + .5) - .5); float g = .045 * (exp(-l.x * l.x / .0022) + exp(-l.y * l.y / .0022)); vec2 m = fract(p.xy) - .5; float dish = -.05 * exp(-dot(m, m) * 7.);
  vec2 q = vec2(sd2(p.xy) + R, abs(p.z) - (H - g + dish) + R); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - R; }
vec3 nrm(vec3 p) { vec2 e = vec2(.0035, -.0035); return normalize(e.xyy * sd(p + e.xyy) + e.yyx * sd(p + e.yyx) + e.yxy * sd(p + e.yxy) + e.xxx * sd(p + e.xxx)); }
float box(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1. - smoothstep(b - s, b + s, v)); }
vec3 envA(vec3 d) { vec3 c = vec3(.012, .014, .02) + .03 * smoothstep(-.2, 1., d.y); // a dark room with one long lamp above and a tall dim window behind the viewer
  if (d.y > .02) { vec2 q = d.xz / d.y; c += vec3(3.4, 3.1, 2.7) * box(q.x, -1.6, 1.5, .12) * box(q.y, .1, .75, .08); }
  if (d.z > .02) { vec2 q = d.xy / d.z; c += vec3(.75, .85, 1.1) * box(q.x, -.62, -.2, .03) * box(q.y, .12, .75, .03) + vec3(.05, .055, .07); } return c; }
vec3 envB(vec3 d) { if (d.z < 0.) { float h = d.y; vec3 s = mix(vec3(1.0, .95, .86), vec3(.62, .82, 1.1), smoothstep(-.1, .8, h)) * 2.1; return mix(s, vec3(.55, .6, .5), smoothstep(.02, -.35, h)); } return vec3(.62, .6, .57) * (.75 + .35 * d.y); }
vec3 env(vec3 d) { return uMode < .5 ? envA(d) : envB(d); }
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float s = 0.; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1); vec3 w = mix(1. - f, f, o); s += w.x * w.y * w.z * hash(i + o); } return s; }
// one light in the heart of a piece, a haze that is not the same everywhere
float core(vec3 p) { vec2 m = p.xy - uHeart; float a = dot(m, m) + p.z * p.z * 1.6; float c = cloud(p * 3.1 + uAt); return (1.5 / (1. + a * 3.2) + .2) * (.55 + .9 * c * c); }
vec3 outside(vec3 q, vec3 r) { vec3 w = uAt + q * uSize; vec3 h = w + r * ((-14. - w.z) / min(r.z, -.05)); vec2 uv = vec2(h.x / 60. + .5, (h.y + 7.) / 34.); return texture(uOut, clamp(uv, 0., 1.)).rgb * 1.55; }
void main() { vec3 rd = normalize(vP - uCam), p = vP; float t = 0.; bool hit = false; vec3 ro = p - rd * .02;
  for (int i = 0; i < 70; i++) { p = ro + rd * t; float d = sd(p); if (d < .0012) { hit = true; break; } t += d * .9; if (t > 8.) break; }
  if (!hit) discard; vec4 cl = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_FragDepth = .5 * cl.z / cl.w + .5;
  vec3 n = nrm(p); float c = clamp(dot(-rd, n), 0., 1.), F = .04 + .96 * pow(1. - c, 5.); vec3 L = vec3(0.), T = vec3(1.), sig = -log(clamp(uCol, .015, .985)) * uDens, d = refract(rd, n, 1. / 1.5), q = p - n * .012;
  vec3 hot = mix(uCol, vec3(1.), .22);
  for (int b = 0; b < 5; b++) { float s = 0.; for (int i = 0; i < 26; i++) { float w = -sd(q + d * s); if (w < .003) break; s += max(w * .92, .004); }
    for (int i = 0; i < 6; i++) { float u = (float(i) + .5) / 6. * s; vec3 x = q + d * u; float k = core(x); L += T * exp(-sig * u) * mix(uCol, hot, smoothstep(.5, 1.3, k)) * k * uGlow * s / 6.; }
    T *= exp(-sig * s); q += d * s; vec3 m = nrm(q); vec3 r = refract(d, -m, 1.5); float f = 1.;
    if (dot(r, r) > .1) { float cc = clamp(dot(r, m), 0., 1.); f = .04 + .96 * pow(1. - cc, 5.); vec3 e = env(r); if (uMode > .5) { if (r.z < -.05 && uGlow < .3) e = outside(q, r); if (abs(m.z) < .7) e *= m.y > .5 ? .9 : .3; } L += T * (1. - f) * e; }
    T *= f; if (f < .06) break; d = reflect(d, m); q -= m * .012; }
  L += T * uCol * uGlow * .3; o = vec4(L * (1. - F) + env(reflect(rd, n)) * F, 1.); }`;
export const vert = `out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const OUT = { value: null }; export const heart = (c) => { const mx = c.reduce((a, b) => a + b[0] + .5, 0) / c.length, my = c.reduce((a, b) => a + b[1] + .5, 0) / c.length; const n = c.map(([x, y]) => [x + .5, y + .5]).sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; return new THREE.Vector2((n[0] + mx) / 2, (n[1] + my) / 2); };
export const pieces = []; // every piece in the picture, for light and coloured shadow
export function piece(kind, cells, x, y, z, s, mode, { glow = 1, dens = 1, tint } = {}) {
  const w = Math.max(...cells.map((c) => c[0])) + 1, h = Math.max(...cells.map((c) => c[1])) + 1; let mask = 0; for (const [a, b] of cells) mask |= 1 << (a + 4 * b);
  const g = new THREE.BoxGeometry(w, h, 1).translate(w / 2, h / 2, 0), col = new THREE.Color(TINTS[tint] ?? KIND[kind].col), words = kind === "words";
  const u = { uMask: { value: mask }, uCol: { value: new THREE.Vector3(col.r, col.g, col.b) }, uCam: { value: new THREE.Vector3() }, uGlow: { value: glow * (words ? .8 : 1) }, uMode: { value: mode }, uDens: { value: dens * (words ? .5 : 1) }, uAt: { value: new THREE.Vector3(x, y, z) }, uSize: { value: s }, uOut: OUT, uHeart: { value: heart(cells) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag.replace("uniform mat4 projectionMatrix, modelViewMatrix;", "uniform mat4 projectionMatrix, modelViewMatrix;"), uniforms: u }));
  m.position.set(x, y, z); m.scale.setScalar(s); m.onBeforeRender = (r, sc, cam) => { m.worldToLocal(u.uCam.value.setFromMatrixPosition(cam.matrixWorld)); m.material.uniformsNeedUpdate = true; };
  m.userData = { cells, s, col, glow: u.uGlow.value }; m.flat = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); pieces.push(m); return m; }
// fills a well by dropping pieces; no row is ever quite full, because a full row means that the context is being compacted
export function fill(W, Hc, target, seed, weights) { let r = seed * 7919; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5; i++) rnd(); const names = Object.entries(weights).flatMap(([k, n]) => Array(n).fill(k)); let champ = null;
  for (let round = 0; round < 160; round++) { const g = Array.from({ length: Hc + 6 }, () => Array(W).fill(0)), out = [], hs = () => Array.from({ length: W }, (_, x) => { let t = 0; for (let y = 0; y < Hc + 4; y++) if (g[y][x]) t = y + 1; return t; }); let sum = 0, last = "";
    for (let i = 0; i < 90; i++) { const now = hs(); if (now.reduce((a, b) => a + b, 0) / W >= target) break; let best = null;
      for (let tries = 0; tries < 3; tries++) { const kind = names[Math.floor(rnd() * names.length)]; if (kind === last) continue; const V = KIND[kind].v[Math.floor(rnd() * KIND[kind].v.length)];
        for (let n = 0; n < 4; n++) { const c = turn(V, n), w = Math.max(...c.map((a) => a[0])) + 1; for (let x = 0; x + w <= W; x++) { const free = (y) => c.every(([a, b]) => y + b >= 0 && !g[y + b][x + a]); let y = Hc + 1; while (free(y - 1)) y--;
          let holes = 0, full = 0, same = 0; for (const [a, b] of c) { for (let k = y + b - 1; k >= 0 && !g[k][x + a] && !c.some(([p, q]) => p === a && q + y === k); k--) holes++; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g[y + b + j]?.[x + a + i] === kind) same++; }
          for (let k = y; k < y + 4; k++) if (g[k].filter(Boolean).length + c.filter(([, b]) => b + y === k).length === W) full++;
          const nh = [...now]; for (const [a, b] of c) nh[x + a] = Math.max(nh[x + a], y + b + 1); let bump = 0; const mean = nh.reduce((p, q) => p + q, 0) / W; for (let k = 0; k < W; k++) bump += (nh[k] - mean) ** 2;
          const sc = bump * .5 + holes * 2.2 + full * 25 + same * 2.5 + rnd() * .6; if (!best || sc < best.sc) best = { sc, kind, c, x, y, bump }; } } }
      if (!best) continue; for (const [a, b] of best.c) g[best.y + b][best.x + a] = best.kind; if (best.kind === "words") best.tint = Object.keys(TINTS)[Math.floor(rnd() * 5)]; out.push(best); last = best.kind; }
    const top = hs(), mean = top.reduce((a, b) => a + b, 0) / W, full = g.filter((q) => q.every(Boolean)).length, cells = g.flat().filter(Boolean).length; let bump = top.reduce((a, b) => a + (b - mean) ** 2, 0); let same = 0; g.forEach((row, y) => row.forEach((k, x) => { if (k && (row[x + 1] === k)) same += .0; }));
    const sc = Math.abs(mean - target) * 6 + full * 40 + Math.abs(bump - W * .9) * .5 + (mean * W - cells) * .35 + out.reduce((a, b) => a + Math.max(0, b.sc - 6) * .05, 0); if (!champ || sc < champ.sc) champ = { sc, out, g }; }
  return champ; }
export function best(g, W, Hc, kind, from = 0, V = KIND[kind].v) { const now = Array.from({ length: W }, (_, x) => { let t = 0; for (let y = 0; y < Hc + 4; y++) if (g[y]?.[x]) t = y + 1; return t; }); let b = null; for (const v of V) for (let n = 0; n < 4; n++) { const c = turn(v, n), w = Math.max(...c.map((a) => a[0])) + 1; for (let x = from; x + w <= W; x++) { const free = (y) => c.every(([a, q]) => y + q >= 0 && !g[y + q]?.[x + a]); let y = Hc + 1; while (free(y - 1)) y--; let holes = 0, full = 0; for (const [a, q] of c) for (let k = y + q - 1; k >= 0 && !g[k][x + a] && !c.some(([p, z]) => p === a && z + y === k); k--) holes++;
    for (let k = y; k < y + 4; k++) if ((g[k] ?? []).filter(Boolean).length + c.filter(([, q]) => q + y === k).length === W) full++; const nh = [...now]; for (const [a, q] of c) nh[x + a] = Math.max(nh[x + a], y + q + 1); const mean = nh.reduce((p, q) => p + q, 0) / W, bump = nh.reduce((p, q) => p + (q - mean) ** 2, 0), sc = bump * .5 + holes * 2.2 + full * 25; if (!b || sc < b.sc) b = { sc, kind, c, x, y }; } } return b; }
