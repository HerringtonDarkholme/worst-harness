// A goal is reached: what the light does. Only the light of the pieces goes; the pieces themselves stay where they are, because the context has not changed.
//   heard    one deep light runs through the well from below
//   gather   the rows begin to glow from the lowest up, the edge of the sheet gathers light, the room gets darker
//   breath   dark and still
//   strike   the brightest moment: the whole stack flashes from within, once, and a white line runs up; splinters of glass rise inside the cabinet; then the light falls off softly
// shape(t, moments, top)   the state at the time t; top: how many rows there are      rowLight(state, row)   how bright a row is, the same sum as in ROWS_GL      createShards()   the splinters
import * as THREE from "three";
export const AFTER = 2.8; // seconds from the strike until everything is as it was
const FAST = 46, FALL = 1.9, PEAK = 6.2, clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export function shape(t, m, top, still = false) {
  const since = t - m.strike, all = Math.max(top, 3), o = { beam: 0, beamK: 0, rise: 0, up: 0, dark: 0, dim: 0, since: -1, run: [0, 0] };
  if (still) { const on = soft((t - m.heard) / 0.6) * (1 - soft((since - 0.6) / 1.2)); return { ...o, rise: 99, up: on * 0.9, dim: on * 0.18 }; } // one calm light, and then as it was
  if (since < 0) {
    const pass = Math.min(1.7, Math.max(0.9, m.gather - m.heard + 0.35)), b = (t - m.heard) / pass, g = clamp((t - m.gather) / Math.max(0.2, m.breath - m.gather)), hush = soft((t - m.breath) / 0.14);
    if (b > 0 && b < 1) { o.beam = -2.5 + b * 23.5; o.beamK = Math.sin(Math.PI * b) ** 0.6 * (1 - hush); o.run = [o.beam, o.beamK * 0.55]; }
    o.rise = g > 0 ? 0.4 + soft(g * 0.92 + 0.04) * (all + 2.2) : 0; o.up = g > 0 ? soft(g * 5) * (1 + 1.2 * g) : 0; o.dark = hush; o.dim = Math.max(0.6 * soft(g), 0) + (0.86 - 0.6 * soft(g)) * hush; return o;
  }
  o.since = since; o.rise = all; o.dim = 0.86 * (1 - soft((since - 0.05) / 1.9)); o.run = [Math.min(since * FAST, 40), 1.5 * beat(since) + (since < 0.5 ? 0.6 : 0)]; return o;
}
/** 1 on the beat, 0 before it and when it is over */ const beat = (t) => (t < 0 ? 0 : soft(t / 0.05) * (0.72 * Math.exp(-Math.max(0, t - 0.13) * 5.5) + 0.28) * (1 - soft((t - 0.1) / FALL)));
export const rowLight = (o, r) => { const up = o.beamK * 3.2 * Math.exp(-(((r - o.beam) / 1.5) ** 2)) + o.up * soft((o.rise - r) / 1.8); if (o.since < 0) return (1 + up) * (1 - 0.92 * o.dark); const e = r - o.since * FAST; return 1 + PEAK * beat(o.since) + 2.5 * Math.exp(-e * e / 1.2); };
/** What is not in the main well: it goes dark with the room */ export const aside = (o) => 1 - 0.8 * o.dim;
export const ROWS_GL = /* glsl */`uniform vec4 G, B; uniform float D; float gs(float t) { t = clamp(t, 0., 1.); return t * t * (3. - 2. * t); }
  float beat() { float t = B.y; return t < 0. ? 0. : gs(t / .05) * (.72 * exp(-max(0., t - .13) * 5.5) + .28) * (1. - gs((t - .1) / ${FALL.toFixed(2)})); }
  /** The white line that runs up on the beat */ float lineAt(float r) { float e = r - B.y * ${FAST.toFixed(1)}; return B.y < 0. ? 0. : exp(-e * e / (e > 0. ? .10 : .9)); }
  float rowLight(float r) { if (B.y >= 0.) return 1. + ${PEAK.toFixed(1)} * beat() + 2.5 * lineAt(r); return (1. + G.y * 3.2 * exp(-(r - G.x) * (r - G.x) / 2.25) + G.w * gs((G.z - r) / 1.8)) * (1. - .92 * B.x); }
  /** The light in the empty part of the well: the one that runs through, and the one that leaves */ float riseAt(float r) { float b = r - G.x; return G.y * exp(-b * b / 5.) + .62 * beat() * exp(-max(0., r - G.z) * .3) + 1.6 * lineAt(r); }
  /* c: glass in front of the dark board, premultiplied; r: the row, below 0 outside of the well */
  vec4 lit(vec4 c, float r, bool inside) { if (B.w <= 0.) return c; if (!inside) return vec4(c.rgb * mix(1., 1. - .8 * D, B.w), c.a);
    float f = beat(), m = max(c.r, max(c.g, c.b)); vec3 x = c.rgb * rowLight(r); /* white in the heart, coloured at the edge */ float hue = m - min(c.r, min(c.g, c.b)); x = max(x + (x - m * rowLight(r)) * .13 * f * step(.02, hue), 0.); x += vec3(1., .96, .88) * f * f * 3.4 * smoothstep(.34, 1.15, m) * m; x += vec3(1., .98, .94) * lineAt(r) * (.5 + 2.2 * m) * c.a;
    x += (1. - c.a) * ((vec3(.05, .085, .15) * riseAt(r) + vec3(.55, .6, .66) * lineAt(r)) * smoothstep(-.1, .6, r) * smoothstep(18.3, 17.6, r)); return vec4(mix(c.rgb, x, B.w), c.a); }`;

const MOST = 110, vert = /* glsl */`in vec4 aFrom, aGo, aLook, aTurn; uniform float uT, uTop; uniform vec2 uBox; in float side; in vec3 bary; out vec3 vN, vW, vC, vB; out vec2 vP; out float vA, vH, vS, vF;
  void main() { float t = max(uT - aFrom.w, 0.), life = aTurn.w, q = t / life; float s = sin(aGo.w * t + aTurn.x * 9.), c = cos(aGo.w * t + aTurn.x * 9.); vec3 a = normalize(aTurn.xyz + vec3(.001));
    mat3 R = mat3(c) + (1. - c) * outerProduct(a, a) + s * mat3(0., a.z, -a.y, -a.z, 0., a.x, a.y, -a.x, 0.);
    vec3 p = aFrom.xyz + aGo.xyz * (1. - exp(-1.5 * t)) / 1.5; p.y -= .16 * t * t; float w = uBox.y - uBox.x, x = mod(p.x - uBox.x, 2. * w); p.x = uBox.x + (x > w ? 2. * w - x : x); /* the panes of the cabinet throw them back */
    vA = uT < aFrom.w || q > 1. ? 0. : min(1., t / .04) * (1. - q) * (1. - q * q); vA *= 1. - smoothstep(uTop - 1.4, uTop - .1, p.y); /* none leaves the cabinet */ vH = exp(-t * 2.); vC = aLook.rgb; vS = side; vB = bary; vP = position.xy; vF = abs(aLook.w); vec3 form = vec3(.5 + .4 * fract(life * 7.3), 1.1 + 1.1 * fract(life * 13.7), 1.);
    vN = R * normalize(normal / form); vec3 v = p + R * (position * form) * vF; vF = aLook.w < 0. ? 1. : 0.; vW = v; gl_Position = vA > 0. ? projectionMatrix * viewMatrix * vec4(v, 1.) : vec4(2., 2., 2., 1.); }`;
const frag = /* glsl */`precision highp float; in vec3 vN, vW, vC, vB; in vec2 vP; in float vA, vH, vS, vF; out vec4 o;
  void main() { vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, V) < 0.) n = -n; vec3 r = reflect(-V, n); float F = .04 + .96 * pow(1. - max(dot(n, V), 0.), 4.), face = step(.001, vB.x + vB.y + vB.z), near = vF;
    float glint = pow(max(dot(r, normalize(vec3(-.2, .72, .66))), 0.), 26.) + pow(max(dot(r, normalize(vec3(.42, .05, .9))), 0.), 40.); /* it turns through the light for a moment */
    vec3 hue = vC / max(max(vC.r, max(vC.g, vC.b)), .05), c; float a;
    if (face > .5) { float w = mix(.045, .2, near), one = 1. - smoothstep(0., w * 1.6, vB.x), rest = 1. - smoothstep(0., w * .7, min(vB.y, vB.z)), soft_ = mix(1., smoothstep(0., .3, min(vB.x, min(vB.y, vB.z))), near), band = exp(-pow((vP.x * .8 + vP.y * .55 + r.x * 1.6 - .1) / mix(.07, .16, near), 2.));
      /* clear in the middle: it only tints what is behind it; one edge carries the light, a streak goes over it */ c = hue * (.035 + .16 * vH) + mix(hue, vec3(1.), .55) * one * (.8 + 1.6 * vH) * mix(1., .35, near) + hue * rest * .22 + vec3(.95, .98, 1.) * (band * (.05 + 1.5 * glint) + glint * .12 + F * .12); a = .05 + .16 * one + .1 * band * glint; c *= soft_ + near * one * .3; a *= soft_; }
    else { if (near > .5) discard; c = vS > .5 ? mix(hue, vec3(1.), .5) * (.6 + 1.6 * vH + 2.2 * glint) : hue * (.05 + .2 * vH) + vec3(.95, .98, 1.) * (glint * .8 + F * .25); a = vS > .5 ? .22 : .07; }
    o = vec4(c * vA, a * vA); }`;
export function createShards() {
  const geo = new THREE.InstancedBufferGeometry(); { // a thin splinter with ground edges; the first of them is broad
    const A = [[-0.5, -0.36], [0.56, -0.2], [-0.08, 0.62]], z = 0.07, v = [], sd = [], ba = [], I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], O = [0, 0, 0], tri = (a, b, c, side, w) => { v.push(...a, ...b, ...c); sd.push(side, side, side); ba.push(...(w ? w.flat() : [O, O, O].flat())); };
    const k = [0.8, 0.8, 0.86], f = A.map(([x, y], i) => [x * k[i], y * k[i], z]), m = A.map(([x, y]) => [x, y, 0]), b = A.map(([x, y], i) => [x * k[i], y * k[i], -z]); tri(f[0], f[1], f[2], 0, [I[1], I[2], I[0]]); tri(b[0], b[2], b[1], 0, [I[1], I[0], I[2]]); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, e = i ? 0 : 1; tri(m[i], m[j], f[j], e); tri(m[i], f[j], f[i], e); tri(m[j], m[i], b[i], 0); tri(m[j], b[i], b[j], 0); }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute("side", new THREE.Float32BufferAttribute(sd, 1)); geo.setAttribute("bary", new THREE.Float32BufferAttribute(ba, 3)); geo.computeVertexNormals(); }
  const attr = Object.fromEntries(["aFrom", "aGo", "aLook", "aTurn"].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return [n, a]; })); geo.instanceCount = MOST;
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uT: { value: -1 }, uBox: { value: new THREE.Vector2(0, 1) }, uTop: { value: 1 } }, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), mesh = new THREE.Mesh(geo, mat), scene = new THREE.Scene().add(mesh); mesh.frustumCulled = false; let live = false;
  return { scene, get live() { return live; },
    /** cells: [{ x, y, z, row, col }], the middle of each square; s: its size; left, right, high: the inside of the cabinet */
    fire(cells, s, left, right, high, rnd = Math.random) { const r = (a, b) => a + rnd() * (b - a), n = cells.length ? Math.min(MOST, Math.max(50, cells.length * 2)) : 0; mat.uniforms.uTop.value = high; mat.uniforms.uBox.value.set(left + s * 0.12, right - s * 0.12); geo.instanceCount = n; for (let i = 0; i < n; i++) { const c = cells[Math.floor((((i * 37) % n + 0.5) / n) * cells.length)], size = i > n - 7 ? 2 : i % 3 ? 0 : 1 /* many small ones, some of middle size, and a few close to the eye, a little out of focus */, slow = [1, 0.8, 0.6][size]; attr.aFrom.setXYZW(i, c.x + r(-0.45, 0.45) * s, c.y + r(-0.4, 0.45) * s, c.z + (size === 2 ? 0.75 : r(0.15, 0.55)) * s, r(0, 0.1)); attr.aGo.setXYZW(i, r(-2.4, 2.4) * s, r(6, 25) * s * slow, 0, r(3, 8) * slow * (rnd() < 0.5 ? -1 : 1)); attr.aLook.setXYZW(i, c.col.x, c.col.y, c.col.z, s * [r(0.17, 0.27), r(0.4, 0.6), -r(0.95, 1.2)][size]); attr.aTurn.setXYZW(i, r(-1, 1), r(-1, 1), r(-0.5, 0.5), r(1.1, 2.2)); } for (const a of Object.values(attr)) a.needsUpdate = true; live = n > 0; mat.uniforms.uT.value = 0; },
    at(t) { mat.uniforms.uT.value = t; if (t < 0 || t > 2.6) live = false; }, dispose() { geo.dispose(); mat.dispose(); } };
}
