// Words that belong to a thing. Each stands on a flat place of the room (room.js, `places`), in its perspective, and throws a hair of shadow on the glass behind it.
//   signs.at(name)   the sign on that place, made when it is first asked for      sign.draw(key, (g, w, h) => …)   in units of the room; only when the key is another one
//   put(g, text, x, y, size, { w, c, al, most })   one line, cut or drawn together so that it is no wider than `most`. Returns where it ends
//   paint(map, shape)   the same kind of sheet, but straight on the window: the line you write in, the menu
import * as THREE from "three";
import { LABEL, onFonts, polyglot } from "../../engine/fonts.js";
import { fitted } from "../../engine/fit.js";
/** SIGN: the face of the fixed names on the plates (Next, Context, Stop), small and in capitals; a name that somebody gave is never set in it. MARK: the etched lines */
export const SIGN = "'Falling Sign', sans-serif", MARK = "rgba(150,212,240,";
/** A fine rule on the line of the letters, with a small foot at its end: it leads from a name to what belongs to it */
export const rule = (g, a, b, y, k = 1) => { if (b - a < 0.25) return; g.fillStyle = `${MARK}${0.42 * k})`; g.fillRect(a, y - 0.014, b - a, 0.018); g.fillStyle = `${MARK}${0.85 * k})`; g.fillRect(b - 0.022, y - 0.09, 0.022, 0.094); };
/** Corner marks: this can be pressed */
export const nook = (g, w, h, k = 1, q = 0.1, l = 0.13, t = 0.02) => { g.fillStyle = `${MARK}${0.72 * k})`; for (const [x, y, a, b] of [[q, q, 1, 1], [w - q, q, -1, 1], [q, h - q, 1, -1], [w - q, h - q, -1, -1]]) { g.fillRect(Math.min(x, x + a * l), Math.min(y, y + b * t), l, t); g.fillRect(Math.min(x, x + a * t), Math.min(y, y + b * l), t, l); } };
/** A name and its value: the name small in capitals, the value in the letters of the plate; both grow smaller together where the plate is short */
export const pair = (g, a, b, x, y, z, o = {}) => { const long = (z) => wide(g, a.toUpperCase(), z * 0.8, 700, SIGN) + z * (0.104 * a.length + 0.42) + wide(g, b, z * 1.04, 700) + z * 0.0125 * b.length, full = long(z), most = o.most ?? Infinity; if (full > most) z *= Math.max(0.8, most / full); const W = long(z), x0 = o.al === "c" ? x - W / 2 : x; return put(g, b, put(g, a, x0, y, z, { fixed: true, c: "#c9dbe6" }) + z * 0.42, y, z * 1.04, { w: 700, c: o.c }); };

export const INK = { light: "#eef3f5", soft: "#c3ccd1", dim: "#9ba7ae", key: "#dcd8ce", amber: "#ffcf87", red: "#ffa79b", green: "#9ce8bd" };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); }, inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;
export const one = (t) => `${t ?? ""}`.replace(/\s+/g, " ").trim();
const face = (s, w, f = LABEL) => `${w} ${s}px ${f}`;
// a canvas measures letters of a whole number of pixels best, so everything is measured large
export const wide = (g, t, s, w = 600, f) => { g.save(); g.font = face(100, w, f); const n = g.measureText(t).width * s / 100; g.restore(); return n; };
export const cutTo = (g, t, s, most, w = 600, f) => { g.save(); g.font = face(100, w, f); const n = fitted(g, one(t), (most * 100) / s); g.restore(); return n; };
export function put(g, t, x, y, s, { w = 600, c = INK.light, al = "l", most = Infinity, least = 0.86, f, shadow = 0.62, sp = 0.012, glow, fixed = false } = {}) {
  t = one(t); if (!t) return x; if (fixed) { t = t.toUpperCase(); f = SIGN; w = 700; s *= 0.8; if (sp === 0.012) sp = 0.13; } let W = wide(g, t, s, w, f) + sp * s * t.length; if (W > most) { const k = Math.max(least, most / W); s *= k; W *= k; if (W > most * 1.001) { t = cutTo(g, t, s, most - sp * s * t.length * 0.5, w, f); W = wide(g, t, s, w, f) + sp * s * t.length; } } if (al === "r") x -= W; if (al === "c") x -= W / 2;
  g.font = face(s, w, f); g.letterSpacing = `${sp * s}px`; g.textAlign = "left"; g.textBaseline = "alphabetic"; if (shadow) { const a = g.globalAlpha; g.globalAlpha = a * shadow; g.fillStyle = "#000"; g.fillText(t, x + s * 0.035, y + s * 0.05); g.globalAlpha = a; } etch(g, t, x, y, s, c, glow); g.letterSpacing = "0px"; return x + W;
}
/** glow: the colour of that light; on coloured glass its own colour, else it turns grey. Letters of light, etched into the glass: a sharp core, a thin cool light round it, and faintly the same letters once more from the back face. Its strength: ETCH.halo and ETCH.twin, 0: plain letters */
export const ETCH = { halo: 0.38, twin: 0.12, far: 0.05 };
export const etch = (g, t, x, y, s, c, glow = "120,205,255") => { const k = g.getTransform().a, a = g.globalAlpha; g.fillStyle = c; if (ETCH.halo && s * k > 9) { if (ETCH.twin && s * k > 20) { g.globalAlpha = a * ETCH.twin; g.fillStyle = `rgb(${glow})`; g.fillText(t, x + s * ETCH.far * 0.78, y + s * ETCH.far); g.globalAlpha = a; } g.shadowColor = `rgba(${glow},${ETCH.halo})`; g.shadowBlur = s * k * 0.26; g.fillStyle = c; g.fillText(t, x, y); g.shadowColor = "#0000"; g.shadowBlur = 0; } else g.fillText(t, x, y); };
/** Two lines at most, broken between words */
export const lines = (g, t, s, most, n = 2, w = 500) => { const out = []; let rest = one(t); while (rest && out.length < n) { if (out.length === n - 1 || wide(g, rest, s, w) <= most) { out.push(cutTo(g, rest, s, most, w)); break; } let k = 0, at = -1; while ((k = rest.indexOf(" ", k + 1)) > 0 && wide(g, rest.slice(0, k), s, w) <= most) at = k; if (at < 0) { out.push(cutTo(g, rest, s, most, w)); break; } out.push(rest.slice(0, at)); rest = rest.slice(at + 1); } return out; };

/** A canvas as a picture on the chip, with clean edges */
export function createLeaf() {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")), map = new THREE.CanvasTexture(canvas); canvas.width = canvas.height = 2; map.colorSpace = THREE.NoColorSpace; map.premultiplyAlpha = true; map.anisotropy = 8; let key = null;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.frustumCulled = false;
  return { mesh, map, g, canvas, stale() { key = null; }, /** w, h: the size in its own units, k: pixels in one of them */ draw(name, w, h, k, fn, soft = true) { const cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k)), now = `${cw} ${ch} ${name}`; if (now === key) return false; key = now; if (canvas.width !== cw || canvas.height !== ch) { map.dispose(); canvas.width = cw; canvas.height = ch; } map.generateMipmaps = soft; map.minFilter = soft ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / w, 0, 0, ch / h, 0, 0); g.globalAlpha = 1; fn(g, w, h); map.needsUpdate = true; return true; },
    set alpha(a) { if (mat.opacity === a) return; mat.opacity = a; mat.color.setScalar(a); mesh.visible = a > 0.004; }, get alpha() { return mat.opacity; }, dispose() { map.dispose(); mat.dispose(); mesh.geometry.dispose(); } };
}
export function createSigns({ stage, ratio }) {
  const scene = new THREE.Scene(), all = new Map(); let changed = false, dim = 1; const off = onFonts(() => { for (const s of all.values()) s.leaf.stale(); });
  const api = {
    scene, /** After a new layout every place is another one */ relay() { for (const s of all.values()) { scene.remove(s.leaf.mesh); s.leaf.dispose(); } all.clear(); changed = true; },
    at(name) { let s = all.get(name); if (s) return s; const p = stage.room.places[name]; if (!p) return null; const leaf = createLeaf(); leaf.mesh.matrixAutoUpdate = false; p.o.updateWorldMatrix(true, false); leaf.mesh.matrix.copy(p.o.matrixWorld).multiply(new THREE.Matrix4().makeScale(p.w, p.h, 1)); leaf.mesh.matrixWorldNeedsUpdate = true; scene.add(leaf.mesh); leaf.alpha = dim; s = { leaf, w: p.w, h: p.h, draw(key, fn) { if (leaf.draw(key, p.w, p.h, stage.plan.u * ratio() * 1.25, fn)) changed = true; return s; }, /** Where it is seen, in pixels of the window */ get rect() { const e = p.o.matrixWorld, v = new THREE.Vector3(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) { v.set(x * p.w, y * p.h, 0).applyMatrix4(e); const q = stage.plan.spot(v.x, v.y, v.z); a = Math.min(a, q[0]); c = Math.max(c, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[1]); } return [a, b, c, d]; } }; all.set(name, s); return s; },
    set alpha(a) { if (Math.abs(a - dim) < 0.002) return; dim = a; for (const s of all.values()) s.leaf.alpha = a; changed = true; }, take() { const c = changed; changed = false; return c; }, dispose() { off(); for (const s of all.values()) s.leaf.dispose(); all.clear(); },
  };
  return api;
}
/** Straight on the window: sheets of canvas in pixels of the window, and the light that says what lies under the pointer */
export function createFront({ ratio }) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10), leaves = new Set(); let W = 1, H = 1, changed = false; const off = onFonts(() => { for (const l of leaves) l.stale(); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { s: { value: new THREE.Vector2(1, 1) }, k: { value: 0 }, c: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: "varying vec2 v; void main() { v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 v; uniform vec2 s; uniform float k; uniform vec3 c; void main() { vec2 q = abs(v * s) - s * .5 + 16.; float r = 7., d = length(max(q + r, 0.)) + min(max(q.x, q.y) + r, 0.) - r; float l = exp(-d * d / 1.6) * .62 + exp(-abs(d) / 5.) * .17 + step(d, 0.) * .045; gl_FragColor = vec4(c * l * k, 0.); }" })); glow.renderOrder = 5; glow.frustumCulled = false; glow.visible = false; scene.add(glow); let to = null, lit = 0;
  return {
    scene, camera, /** The light is made ready before it is needed */ warm(renderer) { const v = glow.visible; glow.visible = true; renderer.compile(scene, camera); glow.visible = v; }, resize(w, h) { W = w; H = h; camera.right = W; camera.top = H; camera.updateProjectionMatrix(); for (const l of leaves) l.stale(); changed = true; }, touch() { changed = true; }, take() { const c = changed; changed = false; return c; }, get size() { return [W, H]; },
    leaf(order) { const l = createLeaf(); leaves.add(l); l.mesh.renderOrder = order; l.mesh.visible = false; scene.add(l.mesh); let at = ""; return Object.assign(l, { box: [0, 0, 1, 1], /** Its edges lie on whole pixels, so the letters stay sharp */ set(x0, y0, x1, y1, key, fn) { const r = ratio(), q = [x0, y0, x1, y1].map((v) => Math.round(v * r) / r); l.box = q; const now = q.join(); if (now !== at) { at = now; l.mesh.position.set((q[0] + q[2]) / 2, H - (q[1] + q[3]) / 2, 0); l.mesh.scale.set(q[2] - q[0], q[3] - q[1], 1); changed = true; } if (l.draw(key, q[2] - q[0], q[3] - q[1], r, fn, false)) changed = true; return l; }, show(a) { if (Math.abs(l.alpha - a) > 0.003 || l.mesh.visible !== a > 0.004) { l.alpha = a; l.mesh.visible = a > 0.004; changed = true; } } }); },
    /** A thin light round the thing under the pointer */ light(box, dt, still, c) { if (box) { const key = box.map(Math.round).join(); if (key !== to) { to = key; const [a, b, x, y] = box; glow.position.set((a + x) / 2, H - (b + y) / 2, 0); glow.scale.set(x - a + 32, y - b + 32, 1); glow.material.uniforms.s.value.set(x - a + 32, y - b + 32); if (c) glow.material.uniforms.c.value.set(...c); changed = true; } } else to = to && lit > 0.004 ? to : null; const want = box ? 1 : 0; if (lit === want) return; lit = still ? want : damp(lit, want, 14, dt); if (Math.abs(lit - want) < 0.01) lit = want; glow.material.uniforms.k.value = lit; glow.visible = lit > 0; changed = true; },
    dispose() { off(); for (const l of leaves) l.dispose(); glow.geometry.dispose(); glow.material.dispose(); },
  };
}
// ---------------------------------------------------------------- small pictures of the pieces, for lines of text
const tone = (hex, k, a = 1) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(clamp(v / 255 * k) * 255); return `rgba(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)},${a})`; };
/** A piece of glass, drawn flat. x, y: the middle. s: a square */
export function tiny(g, cells, x, y, s, col, on = 1) {
  const w = Math.max(...cells.map((c) => c[0])) + 1, h = Math.max(...cells.map((c) => c[1])) + 1, x0 = x - (w * s) / 2, y1 = y + (h * s) / 2; g.save(); g.shadowBlur = 0; g.shadowColor = "#0000";
  for (const [a, b] of cells) { const X = x0 + a * s, Y = y1 - (b + 1) * s, q = g.createRadialGradient(X + s * 0.5, Y + s * 0.55, s * 0.05, X + s * 0.5, Y + s * 0.5, s * 0.8); q.addColorStop(0, tone(col, 1.15 * on)); q.addColorStop(1, tone(col, 0.55 * on)); g.fillStyle = q; g.beginPath(); g.roundRect(X + s * 0.035, Y + s * 0.035, s * 0.93, s * 0.93, s * 0.16); g.fill(); g.strokeStyle = tone(col, 1.5 * on, 0.75); g.lineWidth = Math.max(0.6, s * 0.07); g.stroke(); g.fillStyle = `rgba(255,255,255,${0.5 * on})`; g.fillRect(X + s * 0.2, Y + s * 0.1, s * 0.5, Math.max(0.6, s * 0.08)); } g.restore();
}
