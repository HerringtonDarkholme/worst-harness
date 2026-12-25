// A drawn world is flat: everything is a sheet, placed in page pixels from the top left. Colours pass through as they were painted.
import * as THREE from "three";
import { fontVersion, polyglot } from "../../engine/fonts.js";
const PLANE = new THREE.PlaneGeometry(1, 1);
export const VERT = "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
export const paint = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...more });
export const quad = (material, order) => { const m = new THREE.Mesh(PLANE, material); m.renderOrder = order; m.frustumCulled = false; return m; };
export const view = { w: 1, h: 1 };
/** Puts a sheet with its top left corner at x, y. `turn` in radians, clockwise. */
export const place = (mesh, x, y, w, h, turn = 0) => { mesh.position.set(x + w / 2, view.h - y - h / 2, 0); mesh.scale.set(w, h, 1); mesh.rotation.z = -turn; };
/** A sheet to draw and write on. draw(key, fn) only works when the key is new. */
export function sheet(order, { alpha = 1 } = {}) {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")), uniforms = { t: { value: null }, uA: { value: alpha }, uEnd: { value: new THREE.Vector2(-2, -1) } }, mesh = quad(paint(uniforms, "varying vec2 v; uniform sampler2D t; uniform float uA; uniform vec2 uEnd; void main(){ gl_FragColor=texture2D(t,v)*uA*smoothstep(uEnd.x,uEnd.y,v.y); }"), order); let map = null, had = null, w = 0, h = 0, k = 1;
  return {
    mesh, get w() { return w; }, get h() { return h; }, set alpha(a) { uniforms.uA.value = a; mesh.visible = a > 0.004; }, get alpha() { return uniforms.uA.value; },
    size(W, H, ratio) { if (W === w && H === h && ratio === k) return; w = W; h = H; k = ratio; canvas.width = Math.max(1, Math.round(W * k)); canvas.height = Math.max(1, Math.round(H * k)); map?.dispose(); map = new THREE.CanvasTexture(canvas); map.premultiplyAlpha = true; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; uniforms.t.value = map; had = null; },
    /** Fades the sheet out downwards: whole above `from`, gone below `to`, in page pixels. y: where its top is. */
    fade(y, from, to) { uniforms.uEnd.value.set(1 - (to - y) / h, 1 - (from - y) / h); },
    draw(what, fn) { const key = `${what}|${fontVersion()}`; if (key === had || !map) return; had = key; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.save(); fn(g, w, h); g.restore(); map.needsUpdate = true; },
    at(x, y, turn = 0, zoom = 1) { place(mesh, x - (w * (zoom - 1)) / 2, y - (h * (zoom - 1)) / 2, w * zoom, h * zoom, turn); }, dispose() { map?.dispose(); mesh.material.dispose(); },
  };
}
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => 1 - (1 - clamp(t)) ** 3, back = (t) => { const u = clamp(t) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
export const INK = "#2b2a3a", CREAM = "#fbf4e6", GOLD = "#b98a35", CORAL = "#c0391f", LEAF = "#2f7049", SKY = "#235f8c", SOFT = "#5f5868";
