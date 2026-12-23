// Trial A: the reply stands on a sheet of thin pale bark that hangs on two tendrils. It is only as tall as its words; the wheel rolls it.
// Same shape as inside/page.js. `area` (the text engine's own measure of how much is written) tells how tall. The words never move, only edges and tendrils do.
import * as THREE from "three";
import { clamp, damp, picture, release } from "./print.js";
import { createEngraving } from "./engrave.js";
import { FACE } from "./words.js";
import url from "./pictures/sheet.webp";
export const style = {
  colors: { you: "#0d3350", say: "#2b1a0c", tool: "#38260f", dim: "#49351e", ask: "#642a02", option: "#2b1a0c", code: "#23274a", warn: "#642a02", ok: "#1b4415", add: "#1b4415", bad: "#76150e", cut: "#76150e" },
  panel: { fill: "rgba(255,249,232,.60)", tag: "#4f3316", name: "#fff8e8", text: "#2b1a0c", note: "#46331d", run: "#a85c10", ok: "#2f6b26", bad: "#9c2418", ask: "#a34a00", off: "#6d604c", skill: ["#2f5122", "#f6ffe8"] },
  page: 1560, size: 48, glow: 1, fade: [1, 1], words: { face: FACE, weight: 500, scale: 0.97 },
};
// The photograph, in parts of its height: tendrils, upper roll, sheet, lower roll.
const PIC = { w: 1185, h: 1138, up: 0.150, body: 0.228, low: 0.916, end: 0.994 }, WIDE = 0.427 * 16, LEFT = 0.004, SIDE = 0.076, FOOT = 0.728, HEAD = 0.072, PAD = 0.10;
const FRAG = /* glsl */ `uniform sampler2D map; uniform vec3 uTint; uniform vec4 uCut; uniform vec4 uLong; uniform float uTurn, uTime, uGust, uSun; varying vec2 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// vP.x 0..1 across, vP.y in world units from the lower end of the sheet upwards. uLong: roll below, sheet, roll above, world height of the whole photograph.
void main() { float y = vP.y, x = vP.x, v, roll = 0.0, r = 0.0; float low = uLong.x, top = low + uLong.y, over = top + uLong.z, side = abs(x - 0.5);
  if (y < low) { r = y / low; v = mix(uCut.w, uCut.z, r); roll = 1.0; } else if (y < top) { float span = (uCut.z - uCut.y), k = (top - y) / uLong.w / span + uTurn * 0.11; k = abs(mod(k + 1.0, 2.0) - 1.0); v = uCut.y + 0.012 + k * (span - 0.024); x += smoothstep(0.42, 0.5, side) * sin(y * 1.7 + uTime * 1.3) * (0.0012 + 0.004 * uGust) * sign(x - 0.5); }
  else if (y < over) { r = (y - top) / uLong.z; v = mix(uCut.y, uCut.x, r); roll = 1.0; } else { float up = y - over; v = uCut.x * exp(-up / (uCut.x * uLong.w)) ; v = max(v, 0.004); x += (sin(uTime * 0.8 + up * 1.1) * 0.0012 + 0.003 * uGust * sin(uTime * 1.9 + up)) * min(up, 1.5); x += 0.010 * sin(up * 2.1) * up * (vP.x < 0.5 ? 1.0 : -0.7); }
  vec4 t = texture2D(map, vec2(x, 1.0 - v)); if (t.a < 0.004) discard; vec3 c = t.rgb; if (roll < 0.5 && y < top) c = mix(c, textureLod(map, vec2(x, 1.0 - v), 3.2).rgb, 0.55 * smoothstep(0.46, 0.42, side)); if (y < over + 0.1) c = mix(c, dot(c, vec3(0.30, 0.55, 0.15)) * vec3(1.05, 1.0, 0.875), 0.38); // birch, not parchment
 
  // Where the sheet runs into the rolls it lies in their soft shade.
  if (roll < 0.5 && y < top) { c *= 1.0 - 0.30 * exp(-(top - y) * 7.0) - 0.16 * exp(-(y - low) * 12.0); c *= 0.9925 + 0.015 * noise(vec2(vP.x * 40.0, y * 160.0)); c = mix(c, c * vec3(1.05, 1.0, 0.90), uSun * 0.5 * smoothstep(0.30, 0.5, side)); }
  // Bark of a birch: short dark dashes run round the rolls and turn with them.
  if (roll > 0.5) { float a = asin(clamp(r * 2.0 - 1.0, -0.98, 0.98)) + uTurn * 0.9; float dash = smoothstep(0.80, 0.88, noise(vec2(vP.x * 26.0, a * 9.0 + 40.0))) * smoothstep(0.35, 0.6, noise(vec2(vP.x * 7.0, a * 2.0 + 9.0))); c = mix(c, vec3(0.13, 0.075, 0.04), dash * 0.62 * sqrt(max(0.0, 1.0 - pow(r * 2.0 - 1.0, 2.0)))); }
  gl_FragColor = vec4(c * uTint, t.a);
  #include <colorspace_fragment>
}`;
export function createPage({ light, reduced = false, map, area = null }) {
  const group = new THREE.Group(), pic = picture(url), cut = createEngraving(map, { rim: 0.7, deep: 1.2 }), scale = WIDE / PIC.w, whole = PIC.h * scale, geo = new THREE.PlaneGeometry(1, 1); geo.translate(0.5, 0.5, 0);
  const U = { map: { value: pic.t }, uTint: light.tint, uCut: { value: new THREE.Vector4(PIC.up, PIC.body, PIC.low, PIC.end) }, uLong: { value: new THREE.Vector4((PIC.end - PIC.low) * whole, 1, (PIC.body - PIC.up) * whole, whole) }, uTurn: { value: 0 }, uTime: { value: 0 }, uGust: { value: 0 }, uSun: { value: 0.5 }, uBig: { value: new THREE.Vector2(1, 1) } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, fragmentShader: FRAG, vertexShader: "uniform vec2 uBig; varying vec2 vP; void main() { vP = vec2(uv.x, uv.y * uBig.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(uv * uBig, 0.0, 1.0); }" })); mesh.renderOrder = 2; mesh.frustumCulled = false; group.add(mesh);
  const place = { u0: LEFT + SIDE * 0.427, v0: HEAD, u1: LEFT + (1 - SIDE) * 0.427, v1: FOOT }; let fill = -1, turn = 0;
  const lay = () => { const words = (place.v1 - place.v0) * 9 * Math.max(0.12, fill), body = words + PAD * 2, foot = (0.5 - place.v1) * 9 - PAD - U.uLong.value.x; U.uLong.value.y = body; U.uBig.value.set(WIDE, 4.9 - foot); mesh.position.set((LEFT - 0.5) * 16, foot, 0); };
  fill = 1; lay(); fill = -1;
  return { group, place, dress: cut.dress, still: false, ready: pic.ready, map: cut.map, set({ lift = 0 }) { place.v1 = FOOT - lift; lay(); }, roll(rows) { turn += rows * 0.25; if (reduced) U.uTurn.value = turn; },
    update(dt, { gust = 0, sun = 0.5 }) { const want = area ? clamp(area.top) : 1; if (fill < 0 || reduced) { if (fill !== want) { fill = want; lay(); } } else if (Math.abs(want - fill) > 0.0005) { fill = damp(fill, want, want > fill ? 14 : 6, dt); lay(); } U.uTurn.value = damp(U.uTurn.value, turn, 12, dt); if (!reduced) U.uTime.value += dt; U.uGust.value = reduced ? 0 : clamp(gust); U.uSun.value = clamp(sun); },
    dispose() { geo.dispose(); mesh.material.dispose(); cut.dress.dispose(); group.removeFromParent(); release(url); } };
}
