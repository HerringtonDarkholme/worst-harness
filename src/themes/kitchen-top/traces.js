// What the work leaves on the wood: rings of chives under the board (something was written), grains beside the jar (something was read), now and then a leaf of thyme (you asked for something).
// Where each of them falls is decided by dice, so no table looks like another, and nothing comes round again. Before a compaction ends, the table is wiped. No words lie there, and nothing here asks to be looked at.
//   leave(kind)   "board", "jar" or "leaf"     wipe()   all of it goes softly     clear()   at once     lay(L, ratio)   the window has another size     update(dt)   true: it looks different now
import * as THREE from "three";
import { dice } from "../../engine/weave.js";
const MOST = { board: 24, jar: 18, leaf: 5 }, COME = 0.35, GO = 1.2; // so many of each at most: then the oldest goes. Seconds to come and to go
const GREENS = [["#769d38", "#38561a"], ["#638c30", "#2f4b15"], ["#93ab52", "#4c6826"]];
export function createTraces({ view, vertexShader, flat, still, seed = Number(new URLSearchParams(globalThis.location?.search ?? "").get("seed")) || Math.random() }) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d"); let map = null, L = null, all = [], n = 0, box = null, scale = 1, dirty = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, transparent: true, premultipliedAlpha: true, uniforms: { sheet: { value: null }, box: { value: new THREE.Vector4() }, view }, vertexShader, fragmentShader: "varying vec2 q; uniform sampler2D sheet; void main(){ gl_FragColor=texture2D(sheet,vec2(q.x,1.-q.y)); }" })); mesh.frustumCulled = false; mesh.renderOrder = 0.5; mesh.visible = false;
  // the free wood of each kind, in points: x0, y0, x1, y1
  const zones = (P) => { const [bx, by, bx1, by1] = P.BOARDBOX, [jx, jy, jr] = P.JAR, [tx, ty] = P.THYME, edge = P.PAPER[0] - 16; return { board: [bx + 24, by1 + 6, edge - 6, P.CLOTH[1] - P.CLOTH[3] / 2 - 40], jar: [jx - 40, jy + jr + 26, edge, by - 6], leaf: [tx - 98, ty + 74, tx + 62, by - 6] }; };
  const ring = (q, d) => { const [c, dark] = d.pick(GREENS), r = d.of(5.4, 7.6); if (d.odds(0.22)) { g.fillStyle = c; g.beginPath(); g.roundRect(-r * 1.2, -r * 0.62, r * 2.4, r * 1.24, r * 0.4); g.fill(); g.fillStyle = "rgba(235,250,190,.35)"; g.fillRect(-r, -r * 0.42, r * 2, r * 0.26); return; } g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r, r * 0.88, 0, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.ellipse(0, r * 0.06, r * 0.56, r * 0.47, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(232,248,190,.55)"; g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, 0, r * 0.84, r * 0.74, 0, 3.4, 5.4); g.stroke(); };
  const grain = (q, d) => { const r = d.of(5, 7); g.fillStyle = "#e9d6ae"; g.beginPath(); g.ellipse(0, 0, r, r * 0.46, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,250,232,.7)"; g.beginPath(); g.ellipse(-r * 0.15, -r * 0.14, r * 0.6, r * 0.16, 0, 0, 7); g.fill(); };
  const leaf = (q, d) => { const r = d.of(7, 10); g.fillStyle = "#6f8a3a"; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.1, -r * 0.72, r, 0); g.quadraticCurveTo(-r * 0.1, r * 0.72, -r, 0); g.fill(); g.strokeStyle = "rgba(210,226,150,.5)"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-r * 0.8, 0); g.lineTo(r * 0.7, 0); g.stroke(); };
  const LOOK = { board: ring, jar: grain, leaf };
  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); const Z = zones(L.P);
    for (const q of all) { const z = Z[q.kind], a = Math.min(1, q.in) * Math.min(1, q.out); if (a <= 0) continue; const d = dice(seed, "look", q.n), x = z[0] + (z[2] - z[0]) * q.x - box[0], y = z[1] + (z[3] - z[1]) * q.y - box[1], put = (dx, dy) => { g.setTransform(scale, 0, 0, scale, (x + dx) * scale, (y + dy) * scale); g.rotate(q.turn); };
      g.globalAlpha = a * 0.34; put(2.4, 3.4); g.fillStyle = "#1a0802"; const r = q.kind === "leaf" ? 9 : 6.8; for (const k of [1.25, 1]) { g.beginPath(); g.ellipse(0, 0, r * k, r * k * (q.kind === "board" ? 0.88 : 0.5), 0, 0, 7); g.fill(); } g.globalAlpha = a; put(0, 0); LOOK[q.kind](q, d); }
    map.needsUpdate = true;
  };
  const drop = (kind) => {
    const d = dice(seed, "place", n), mine = all.filter((q) => q.kind === kind && q.out >= 1); let best = null, far = -1; // of two throws the one that lies more freely: they never make a heap, and near the board there are more
    for (let i = 0; i < 2; i++) { const p = [d(), kind === "board" ? d() ** 1.7 : d()], near = Math.min(9, ...mine.map((q) => Math.hypot(q.x - p[0], (q.y - p[1]) * 0.8))); if (near > far) { far = near; best = p; } } if (mine.length >= MOST[kind]) mine[0].out = 0.999;
    all.push({ n: n++, kind, x: best[0], y: best[1], turn: d() * 6.283, in: still ? 1 : 0, out: 1 }); dirty = true;
  };
  return {
    mesh, get count() { return all.length; },
    leave(kind) { const d = dice(seed, "many", n); if (kind === "board") for (let i = d.int(1, 3); i--; ) drop(kind); else if (kind === "jar") for (let i = d.int(0, 2); i--; ) drop(kind); else if (kind === "leaf" && d.odds(0.4)) drop(kind); else n++; },
    wipe() { for (const q of all) if (q.out >= 1) q.out = 0.999; }, clear() { all = []; dirty = true; },
    lay(layout, ratio) { L = layout; const z = Object.values(zones(L.P)); box = [Math.min(...z.map((r) => r[0])) - 20, Math.min(...z.map((r) => r[1])) - 20, Math.max(...z.map((r) => r[2])) + 14, Math.max(...z.map((r) => r[3])) + 20]; scale = L.k * ratio; const w = Math.ceil((box[2] - box[0]) * scale), h = Math.ceil((box[3] - box[1]) * scale); if (map && canvas.width === w && canvas.height === h) return; canvas.width = w; canvas.height = h; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.premultiplyAlpha = true; map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; mesh.material.uniforms.sheet.value = map; mesh.material.uniforms.box.value.set(...box); dirty = true; },
    update(dt) { if (!L) return false; for (const q of all) { if (q.in < 1) { q.in = still ? 1 : q.in + dt / COME; dirty = true; } if (q.out < 1) { q.out = still ? 0 : q.out - dt / GO; dirty = true; } } if (!dirty) return false; dirty = false; all = all.filter((q) => q.out > 0); mesh.visible = all.length > 0; paint(); return true; },
    dispose() { map?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); },
  };
}
