// The ground of the reply: an old limb of the oak, broken off high up. The person's words and the answers are carved into its bare pale face; above the break is open sky.
// Same shape as inside/page.js. Also: `under` = the limb belongs behind the things and the near leaves (into the group of the world that moves with the bough), only the letters lie on top.
//   set({ tall })  the long view: the limb is drawn up until its break leaves the picture, and the words reach almost to the upper edge.   set({ season })  spring, summer, autumn, winter
//   set({ turn: true })  another conversation lies there now: its words come up softly.
//   text (the text engine) tells the height of a row and, as `scrolled`, how many rows the wheel has gone back: the lines slide there instead of jumping, and the last one fades.
import * as THREE from "three";
import { clamp, damp, picture, release } from "./print.js";
import { createEngraving } from "./engrave.js";
import { FACE } from "./words.js";
import autumn from "./pictures/limb-autumn.avif";
import spring from "./pictures/limb-spring.avif";
import winter from "./pictures/limb-winter.avif";
import summer from "./pictures/limb.avif";
import { answer } from "../mark.js";
const CODE = "#1f2344", FIELD = "rgba(255,252,242,.46)";
export const style = {
  colors: { you: "#0b2c47", say: "#2b1a0c", tool: "#33220d", dim: "#392815", ask: "#4c1e00", option: "#2b1a0c", code: CODE, warn: "#4c1e00", ok: "#12320e", add: "#12320e", bad: "#5a0c08", cut: "#5a0c08" },
  panel: { fill: "rgba(255,252,242,.46)", tag: "#4f3316", name: "#fff8e8", text: "#2b1a0c", note: "#392815", run: "#a85c10", ok: "#2f6b26", bad: "#9c2418", ask: "#a34a00", off: "#6d604c", skill: ["#2f5122", "#f6ffe8"] },
  page: 1560, size: 48, glow: 1, fade: [0.62, 1], words: { face: FACE, weight: 500, scale: 0.97 },
  // Code stands on a slightly smoother, lighter field. Headings are cut deeper: heavier letters, and light on the lower rim of the cut.
  marks: { ground: FIELD, chip: FIELD, key: "#5e1a4a", str: "#1d4512", num: "#642800", rem: "#46331d", line: "#5a452c", deep: "rgba(255,250,232,.85)", bold: 700, code: 500, answer },
};
// The picture covers u 0..WIDE and v 0..TALL. In the long view everything above FIX moves up by RISE; the face between is stretched, its grain is upright and does not show it.
const WIDE = 0.53987, TALL = 0.9203, FROM = 0.33, FIX = 0.74, RISE = 0.245, HEAD = 0.258, HIGH = 0.052, FOOT = 0.806;
const SEASONS = { spring, summer, autumn, winter };
const FRAG = /* glsl */ `uniform sampler2D map, next; uniform vec3 uTint; uniform float uTall, uMix; varying vec2 vP; vec4 both(vec2 q) { vec4 a = texture2D(map, q); return uMix > 0.0 ? mix(a, texture2D(next, q), uMix) : a; } vec3 soft(vec2 q) { vec3 a = textureLod(map, q, 3.8).rgb; return uMix > 0.0 ? mix(a, textureLod(next, q, 3.8).rgb, uMix) : a; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() { float v = vP.y, up = uTall * ${RISE}, a = ${FROM} - up; if (v < a) v += up; else if (v < ${FIX}) v = ${FROM} + (v - a) / (${FIX} - a) * ${(FIX - FROM).toFixed(3)}; vec2 q = vec2(vP.x / ${WIDE}, 1.0 - v / ${TALL}); vec4 t = both(q); if (t.a < 0.004) discard;
  // Where the words stand the grain is calmer than in the photograph.
  float calm = smoothstep(0.038, 0.056, vP.x) * (1.0 - smoothstep(0.380, 0.402, vP.x)) * smoothstep(0.235, 0.285, v) * (1.0 - smoothstep(0.785, 0.815, v)), pale = smoothstep(0.24, 0.42, t.g); t.rgb = mix(t.rgb, soft(q) * (0.988 + 0.024 * noise(vP * vec2(900.0, 12.0))), calm * 0.80 * pale); t.rgb = mix(t.rgb, dot(t.rgb, vec3(0.30, 0.55, 0.15)) * vec3(1.05, 1.0, 0.90), pale * 0.35);
  gl_FragColor = vec4(t.rgb * uTint, t.a);
  #include <colorspace_fragment>
}`;
export function createPage({ light, reduced = false, map, text = null }) {
  const group = new THREE.Group(), first = picture(summer), cut = createEngraving(map, { rim: 0.6, deep: 1.3 }), geo = new THREE.PlaneGeometry(WIDE * 16, TALL * 9), place = { u0: 0.054, v0: HEAD, u1: 0.386, v1: FOOT }, U = { map: { value: first.t }, next: { value: first.t }, uMix: { value: 0 }, uTint: light.tint, uTall: { value: 0 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, fragmentShader: FRAG, vertexShader: `varying vec2 vP; void main() { vP = vec2(uv.x * ${WIDE}, (1.0 - uv.y) * ${TALL}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }` })); mesh.position.set((WIDE / 2 - 0.5) * 16, (0.5 - TALL / 2) * 9, 0); mesh.renderOrder = -4; group.add(mesh);
  let tall = false, lift = 0, was = 0, fresh = 1, now = "summer", to = null, ready = false, wish = "summer";
  // One season melts into the next. A picture is read when its season comes, and let go when it is over.
  const turn = (dt) => { if (!to && wish !== now) { to = wish; ready = false; const p = picture(SEASONS[to]), t = to; U.next.value = p.t; p.ready.then(() => { if (to === t) ready = true; }, () => { /* the old one stays */ }); } if (!to || !ready) return; U.uMix.value = reduced ? 1 : Math.min(1, U.uMix.value + dt / 4); if (U.uMix.value === 1) { release(SEASONS[now]); now = to; to = null; U.map.value = U.next.value; U.uMix.value = 0; } }; const px = () => text?.row ?? style.size, rowOf = () => px() * 1.42; const lay = () => { place.v0 = tall ? HIGH : HEAD; place.v1 = FOOT - lift; };
  return { group, place, dress: cut.dress, still: false, under: true, ready: first.ready, map: cut.map, get tall() { return tall; }, /* how far the limb is drawn up, 0..1 */ get up() { return U.uTall.value; },
    set(v) { if (v.lift !== undefined) lift = v.lift; if (v.tall !== undefined && v.tall !== tall) { tall = v.tall; cut.alpha(0); } if (SEASONS[v.season]) wish = v.season; if (v.turn) { fresh = 0; cut.alpha(0); was = -1; } lay(); },
    roll() {},
    update(dt, { season: s } = {}) { if (SEASONS[s]) wish = s; turn(dt); U.uTall.value = reduced ? (tall ? 1 : 0) : damp(U.uTall.value, tall ? 1 : 0, 9, dt); const there = 1 - Math.abs(U.uTall.value - (tall ? 1 : 0)); fresh = Math.min(1, fresh + dt / 0.35); cut.alpha(clamp((there - 0.75) / 0.2) * fresh);
      cut.row(rowOf() / map.image.height); const back = Math.floor(text?.scrolled ?? 0); if (was >= 0 && back !== was && !reduced) cut.slide(clamp(back - was, -3, 3)); was = back; cut.ends(false, back >= 1); cut.update(dt); },
    dispose() { geo.dispose(); mesh.material.dispose(); cut.dress.dispose(); group.removeFromParent(); release(SEASONS[now]); if (to) release(SEASONS[to]); } };
}
