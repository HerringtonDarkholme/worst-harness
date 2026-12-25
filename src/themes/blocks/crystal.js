// The clear cut glass of the cabinet: rods, plates and keys with broad ground edges. The ray is refracted, runs inside, is thrown back by the walls and leaves into the room.
import * as THREE from "three";
// the room behind, out of focus: tall windows at night, the table that runs back to them
export const ROOM = /* glsl */`
float sb(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1. - smoothstep(b - s, b + s, v)); }
vec3 wall(vec2 p, float s) { vec3 c = vec3(.006, .008, .014); float up = clamp(p.y / 26., 0., 1.);
  for (int i = 0; i < 7; i++) { float x = -31.5 + 9. * float(i); vec3 sky = mix(vec3(.13, .15, .24), vec3(.028, .05, .12), smoothstep(.0, .8, up)); float f = sb(p.x, x - 3.1, x + 3.1, s) * sb(p.y, 2.2, 27., s); float bars = 1. - .45 * sb(p.y, 15.4, 15.8, s * .8); c += sky * f * max(bars, .1); }
  const vec4 D[8] = vec4[8](vec4(-23., 3.4, .9, 0.), vec4(-15.5, 2.8, .7, 1.), vec4(-3.4, 3.1, .8, 1.), vec4(9.2, 2.9, .75, 0.), vec4(12.1, 3.9, .6, 1.), vec4(15.2, 2.7, .95, 0.), vec4(17.6, 4.1, .65, 1.), vec4(20.2, 3.0, .8, 0.));
  for (int i = 0; i < 8; i++) { float d = length(p - D[i].xy); c += mix(vec3(.62, .36, .14), vec3(.2, .3, .5), D[i].w) * .22 * (1. - smoothstep(D[i].z - s * .6, D[i].z + s * .6, d)); } return c; }
const float WZ = -14.;
vec3 room(vec3 w, vec3 d, float s) { float t = (WZ - w.z) / min(d.z, -.02); vec3 h = w + d * t; if (h.y > 0.) return wall(h.xy, s); vec3 q = w + d * (w.y / max(-d.y, 1e-3)); float f = clamp(-d.y * 2.2, 0., 1.); return wall(vec2(h.x, -h.y * 1.1), s * 1.6) * mix(.5, .1, f) + vec3(.004, .005, .007); }`;
const frag = /* glsl */`
precision highp float; uniform vec3 uH, uCol, uCam, uBody; uniform float uB, uK, uDens, uGlow, uSoft, uBack, uEdge, uWin, uReach; uniform vec2 uPar; uniform vec3 uLamp, uUnder; uniform float uBase; uniform vec4 uBand; uniform sampler2D uHaze; uniform samplerCube uCube; uniform mat4 projectionMatrix, modelViewMatrix, modelMatrix; in vec3 vP; out vec4 o; ${ROOM}
float smx(float a, float b) { float h = max(uK - abs(a - b), 0.); return max(a, b) + h * h / (4. * uK); }
float sd(vec3 p) { vec3 q = abs(p) - uH; float w = .3 * (.010 * sin(p.y * 2.3 + 1.1 * sin(p.x * 1.7)) + .010 * sin(p.x * 2.1 + 1.3 * sin(p.y * 1.3))); w *= min(1., uB * 3.); const float r = .70710678;
  float a = smx(smx(q.x + w, q.y + w), (q.x + q.y + uB * 1.25) * r); a = smx(a, q.z); a = smx(a, (q.x + q.z + uB) * r + w); return smx(a, (q.y + q.z + uB) * r + w); }
vec3 nrm(vec3 p) { vec2 e = vec2(.002, -.002); return normalize(e.xyy * sd(p + e.xyy) + e.yyx * sd(p + e.yyx) + e.yxy * sd(p + e.yxy) + e.xxx * sd(p + e.xxx)); }
// light that has come in through the edges: what is always there, and one lamp in the well at a time (stage.js adds them up)
vec3 inside(vec2 p) { vec3 c = texture(uHaze, p / uH.xy * .5 + .5).rgb * uBase; if (uBand.w > 0.) { vec2 e = uH.xy - abs(p); float s = exp(-min(e.x, e.y) / uReach), f = .7 + .3 * sin(p.x * 1.9 + sin(p.y * 1.3) * 1.4) * sin(p.y * 1.7 + p.x * .6), y = p.y - uBand.y, x = p.x - uBand.x; c += uBand.w * s * f / (y * y * 3. + abs(x) * .55 + x * x * .03 + .8); } return c; }
vec3 W(vec3 d) { return normalize(mat3(modelMatrix) * d); }
// what a ray meets outside: to the back the room, else the blocks and the bronze as they really stand there, and the long lamp above
vec3 env(vec3 q, vec3 d) { vec3 w = (modelMatrix * vec4(q, 1.)).xyz, r = W(d), c = textureLod(uCube, r, 1.2).rgb * 2.2; if (r.z < 0.) c = mix(c, room(w, r, uSoft) * uBack, smoothstep(.25, .6, -r.z));
  if (r.y > .02) { vec2 g = r.xz / r.y; c += uLamp * sb(g.x, -1.6, 1.5, .16) * sb(g.y, .02, .75, .1); c += vec3(.5, .62, .9) * .35 * sb(g.x, -3.6, -2.2, .3) * sb(g.y, -.6, 1.4, .3); }
  // narrow lights to both sides behind the glass: never seen through the flat face, only in the ground edges
  vec2 h = r.yz / max(abs(r.x), .02); float st = sb(h.y, -1.15, -.35, .16) * sb(h.x, -1.3, 1.6, .5); c += (r.x > 0. ? vec3(.95, 1.05, 1.3) : vec3(.8, .75, .85)) * st * uEdge; vec2 g2 = r.xz / max(-r.y, .02); if (r.y < 0.) c += uUnder * sb(g2.y, -1.3, -.3, .2) * sb(g2.x, -2.2, 2.2, .6) * uEdge * .8; return (c + vec3(.010, .012, .017)) * uBase; }
void main() { vec3 rd = normalize(vP - uCam), ro = vP - rd * .02, p = ro; float t = 0.; bool hit = false; for (int i = 0; i < 60; i++) { p = ro + rd * t; float d = sd(p); if (d < .0008) { hit = true; break; } t += d; if (t > 60.) break; } if (!hit) discard;
  vec4 cl = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_FragDepth = .5 * cl.z / cl.w + .5; vec3 n = nrm(p); float c = clamp(dot(-rd, n), 0., 1.), F = .04 + .96 * pow(1. - c, 5.);
  vec3 L = vec3(0.), T = vec3(1.), sig = -log(clamp(uCol, .01, .99)) * uDens, d = refract(rd, n, 1. / 1.52), q = p - n * .01;
  for (int b = 0; b < 7; b++) { float s = 0.; for (int i = 0; i < 48; i++) { float w = -sd(q + d * s); if (w < .0015) break; s += max(w, .002); }
    for (int i = 0; i < 4; i++) { float u = (float(i) + .5) / 4. * s; vec3 x = q + d * u; vec3 h = inside(x.xy); L += T * exp(-sig * u) * (h * uGlow + uBody * uBase) * s / 4.; }
    T *= exp(-sig * s); q += d * s; vec3 m = nrm(q), r = refract(d, -m, 1.52); float f = 1.; if (dot(r, r) > .1) { float cc = clamp(dot(r, m), 0., 1.); f = .04 + .96 * pow(1. - cc, 5.); L += T * (1. - f) * env(q, r); }
    T *= f; if (max(T.x, max(T.y, T.z)) < .02) break; d = reflect(d, m); q -= m * .01; }
  vec3 S = env(p, reflect(rd, n)); L = L * (1. - F) + S * F; float ar = (1. - smoothstep(.985, .998, n.z)) * smoothstep(.80, .90, n.z); vec2 wv = p.xy; float glint = .12 + 1.1 * pow(.5 + .5 * sin(wv.x * .43 + 1.9 + .6 * sin(wv.y * .7)) * sin(wv.y * .31 + .8), 3.) + .8 * exp(-length(vec2(uH.x, uH.y) - vec2(-p.x, p.y)) * .45) + .5 * exp(-length(uH.xy - p.xy) * .7);
  L += ar * (uBase * .16 * glint * (n.y > .2 ? 2.2 : n.y < -.2 ? .55 : 1.) + 1.1 * inside(p.xy)) * vec3(.93, 1., 1.12);
  // a window stands in the upper ground edge, a thin line in the arris above the face
  if (uBase > 0.) { float up = smoothstep(.45, .6, n.y) * smoothstep(.2, .4, n.z), X = (p.x - uPar.x * .5) / uH.x; float w = sb(X, -.62, -.02, .012) * (1. - .9 * sb(X, -.30, -.27, .008)) + .5 * sb(X, .34, .42, .012); float a = (uH.z - p.z) / uB; L += uWin * vec3(.93, .98, 1.) * up * w * smoothstep(.12, .2, a) * smoothstep(.86, .45, a) * 1.5; L += uWin * ar * step(.2, n.y) * vec3(1., .98, .95) * 1.6 * pow(max(0., 1. - abs(X + .25) / .6), 2.); }
  o = vec4(L, 1.); }`;
const vert = "out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
/** All the cut glass of one room. crystal(w, h, d, b, look): b is the broad ground edge, the face lies at z = 0 */
export function createCrystals() {
  const all = [], CUBE = { value: null }, base = { value: 1 }, none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; const v = (value) => ({ value });
  const crystal = (w, h, d, b, { col = "#5b6470", dens = 1, glow = 1, body = [0.004, 0.005, 0.0075], back = 1, soft = 1.2, edge = 1, k = 0.05, reach = 1, win = 1, lamp = [3.4, 3.1, 2.7], below = [0.75, 0.52, 0.3], own } = {}) => {
    const c = new THREE.Color(col), u = { uH: v(new THREE.Vector3(w / 2, h / 2, d / 2)), uB: v(b), uK: v(k), uCol: v(new THREE.Vector3(c.r, c.g, c.b)), uCam: v(new THREE.Vector3()), uBody: v(new THREE.Vector3(...body)), uDens: v(dens), uGlow: v(glow), uSoft: v(soft), uBack: v(back), uEdge: v(edge), uWin: v(win), uUnder: v(new THREE.Vector3(...below)), uLamp: v(new THREE.Vector3(...lamp)), uPar: v(new THREE.Vector2()), uHaze: v(none), uCube: CUBE, uBase: base, uBand: v(new THREE.Vector4()), uReach: v(reach) };
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms: u })), G = new THREE.Group(); m.position.z = -d / 2; G.add(m); m.castShadow = true;
    m.onBeforeRender = (r, s, cam) => { m.worldToLocal(u.uCam.value.setFromMatrixPosition(cam.matrixWorld)); m.material.uniformsNeedUpdate = true; }; m.userData = { w, h, d, reach }; all.push(m); G.glass = m; if (own) soak(m, own); return G;
  };
  /** One white lamp in the room, or none */ const band = (at) => { const p = new THREE.Vector3(); base.value = at ? 0 : 1; for (const m of all) { const b = m.material.uniforms.uBand.value; if (!at) { b.set(0, 0, 0, 0); continue; } m.updateWorldMatrix(true, false); m.worldToLocal(p.copy(at)); b.set(p.x, p.y, p.z, 0.36); } };
  return { crystal, band, all, CUBE };
}
/** Light of its own in a piece of cut glass: [{ x, y, rx, ry, w, c }] in its own space. It enters through the edges and stays near them */
export function soak(m, own) {
  const { w, h, reach } = m.userData, N = 48, M = Math.max(8, Math.round(N * h / w)), D = new Float32Array(N * M * 4);
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N - 0.5) * w, y = ((j + 0.5) / M - 0.5) * h, c = [0, 0, 0]; for (const a of own) { const k = a.w * Math.exp(-(((x - a.x) / a.rx) ** 2 + ((y - (a.y ?? 0)) / (a.ry ?? 9)) ** 2)); for (let q = 0; q < 3; q++) c[q] += a.c[q] * k; } D.set([...c, 1], (j * N + i) * 4); } void reach;
  const u = m.material.uniforms.uHaze; if (u.value.image?.data?.length > 4) u.value.dispose(); const t = new THREE.DataTexture(D, N, M, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; u.value = t;
}
