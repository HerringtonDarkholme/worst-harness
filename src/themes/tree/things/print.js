// A photographed thing in the photographed tree: a cut-out picture that hangs from a point, bends in the wind, takes the light of the scene and lays
// a soft shadow on the bark. World units as in places.js (the picture is 16 x 9), y points up.
import * as THREE from "three";
import { BOUGH, at } from "../places.js";
export { at };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const VERT = /* glsl */ `uniform vec2 uRoot, uSize, uPush; uniform float uBend, uCurl; varying vec2 vUv, vAt;
void main() { vUv = uv; vec2 p = (uv - uRoot) * uSize; float d = length(p) / max(uSize.x, uSize.y), a = uBend * (1.0 - uCurl + uCurl * d); float c = cos(a), s = sin(a); p = mat2(c, s, -s, c) * p + uPush; vec4 w = modelMatrix * vec4(p, 0.0, 1.0); vAt = vec2(w.x / 16.0 + 0.5, 0.5 - w.y / 9.0); gl_Position = projectionMatrix * viewMatrix * w; }`;
// uRim keeps only what lies below a curve: the front of the nest, drawn again before the eggs. uSink darkens a thing from below, as if moss and bark stood around its foot.
const FRAG = /* glsl */ `uniform sampler2D map; uniform vec3 uTint, uInk; uniform float uAlpha, uGain, uBlur, uShade, uSink, uSoft, uWarm; uniform vec3 uFrom, uRim; uniform vec2 uEdge[${BOUGH.length}]; varying vec2 vUv, vAt;
// A shadow falls on the bough only, not on the sky above it. uSoft: how far the upper edge of the bark is softened; 0 = shadow everywhere.
float bark() { float e = uEdge[0].y; for (int i = 1; i < ${BOUGH.length}; i++) if (vAt.x > uEdge[i - 1].x) e = mix(uEdge[i - 1].y, uEdge[i].y, clamp((vAt.x - uEdge[i - 1].x) / (uEdge[i].x - uEdge[i - 1].x), 0.0, 1.0)); return smoothstep(e + 0.004, e + 0.004 + uSoft, vAt.y); }
void main() { vec4 c = texture2D(map, vUv); if (uShade > 0.0) { float a = textureLod(map, vUv, uBlur).a * 0.5 + textureLod(map, vUv, uBlur + 1.4).a * 0.5; gl_FragColor = vec4(uInk, a * uShade * uAlpha * (uSoft > 0.0 ? bark() : 1.0)); if (gl_FragColor.a < 0.004) discard; return; }
  float a = c.a; if (uRim.z > 0.0) { float x = vUv.x * 2.0 - 1.0; a *= smoothstep(0.0, 0.05, uRim.x + uRim.y * x * x - vUv.y); } a *= uAlpha * (uSink > 0.0 ? smoothstep(0.0, uSink, vUv.y - 0.012) : 1.0); float near = uFrom.z > 0.0 ? smoothstep(0.0, uFrom.z, distance(vUv, uFrom.xy)) : 1.0; a *= smoothstep(0.0, 0.5, near); if (a < 0.004) discard;
  vec3 col = c.rgb * uTint * uGain; col = mix(col, col * vec3(1.16, 1.04, 0.80) + vec3(0.05, 0.035, 0.0), uWarm); if (uSink > 0.0) col *= mix(0.42, 1.0, smoothstep(0.0, uSink * 2.4, vUv.y)); col *= mix(0.35, 1.0, near); gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
const quad = new THREE.PlaneGeometry(1, 1, 10, 10), size = new THREE.Vector3();
/** What all things share: light of the hour and season. The lead may write into `tint`. */
export const createLight = (light = {}) => ({ tint: light.tint?.isColor ? { value: light.tint } : light.tint ?? { value: new THREE.Color(1, 1, 1) }, ink: light.ink ?? { value: new THREE.Color(0.035, 0.035, 0.02) } });
const cache = new Map();
/** Pictures are read once and kept while anything uses them. */
export const picture = (url) => { let c = cache.get(url); if (!c) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.flipY = false; c = { t, uses: 0, aspect: 1, ready: null };
  c.ready = (async () => { const img = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: "none", imageOrientation: "flipY", colorSpaceConversion: "none" }); t.image = img; t.needsUpdate = true; c.aspect = img.width / img.height; })(); cache.set(url, c); } c.uses++; return c; };
export const release = (url) => { const c = cache.get(url); if (c && --c.uses <= 0) { c.t.image?.close?.(); c.t.dispose(); cache.delete(url); } };
/** print({url, h | w, root, shadow}) -> a thing with its shadow. root: the point (uv) it hangs from or stands on. */
export function createPrint({ url, light, h = null, w = null, root = [0.5, 1], shadow = 0.5, throwTo = [0.07, -0.08], blur = 3.2, order = 20, curl = 0.6, sink = 0, from = 0, onBough = 0, rim = null }) {
  const pic = picture(url), group = new THREE.Group(), base = { map: { value: pic.t }, uTint: light.tint, uInk: light.ink, uRoot: { value: new THREE.Vector2(...root) }, uSize: { value: new THREE.Vector2(1, 1) }, uBend: { value: 0 }, uCurl: { value: curl }, uAlpha: { value: 1 }, uGain: { value: 1 }, uBlur: { value: blur }, uSink: { value: sink }, uSoft: { value: onBough }, uRim: { value: new THREE.Vector3(...(rim ? [...rim, 1] : [0, 0, 0])) }, uFrom: { value: new THREE.Vector3(root[0], root[1], from) }, uEdge: { value: BOUGH.map((p) => new THREE.Vector2(...p)) }, uWarm: { value: 0 } };
  const make = (shade, push, o) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: { ...base, uShade: { value: shade }, uPush: { value: new THREE.Vector2(...push) } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false })); m.renderOrder = o; m.frustumCulled = false; group.add(m); return m; };
  const dark = shadow ? make(shadow, throwTo, order - 0.5) : null, body = make(0, [0, 0], order);
  const fit = () => { const s = base.uSize.value; if (h) s.set(h * pic.aspect, h); else s.set(w, w / pic.aspect); }; pic.ready.then(fit); fit();
  return { group, ready: pic.ready, body, get size() { return base.uSize.value; }, get dark() { return dark?.material.uniforms.uShade; },
    place(u, v, z = 0) { group.position.set(...at(u, v, z)); return this; }, bend(a) { base.uBend.value = a; }, alpha(a) { base.uAlpha.value = a; group.visible = a > 0.004; }, gain(g) { base.uGain.value = g; }, warm(g) { base.uWarm.value = g; },
    grow(k) { group.scale.setScalar(Math.max(0.001, k)); }, get box() { return boxOf(group, base.uSize.value, root); },
    dispose() { for (const m of group.children) m.material.dispose(); group.removeFromParent(); release(url); } };
}
/** The place of a thing in picture coordinates: [u0, v0, u1, v1]. */
export const boxOf = (group, s, root) => { group.getWorldPosition(size); const k = group.getWorldScale(new THREE.Vector3()).x, x0 = size.x - root[0] * s.x * k, y1 = size.y + (1 - root[1]) * s.y * k; return [x0 / 16 + 0.5, 0.5 - y1 / 9, (x0 + s.x * k) / 16 + 0.5, 0.5 - (y1 - s.y * k) / 9]; };
/** A thing on a stem: swings after a push and comes to rest. */
export const createSwing = (stiff = 34, drag = 3.2) => { let x = 0, v = 0; return { get x() { return x; }, push(p) { v += p; }, to(target, dt) { for (let left = Math.min(dt, 0.1); left > 0; left -= 0.012) { const h = Math.min(0.012, left); v += ((target - x) * stiff - v * drag) * h; x += v * h; } return x; }, rest(p) { x = p; v = 0; } }; };
