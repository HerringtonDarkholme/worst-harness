// What lies on the glass before the world: the strip at the lower edge, names, notices, the menu. Everything is counted in large pixels: `unit` pixels of the screen, always a whole number, so every edge is sharp.
//   paper.sheet(order)   .at(x, y, w, h) in large pixels   .draw(key, (g, w, h) => …)   .hit(x, y) in pixels of the window   .rect
//   label(g, text, x, y, colour)   small pixel letters; words with other letters (Chinese, Japanese, accents) in the round face, as high as they are
import * as THREE from "three";
import { LABEL, onFonts, polyglot } from "../../engine/fonts.js";
import { fitted } from "../../engine/fit.js";
import { pix, small, wide } from "./tex.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;
export const INK = { ground: "rgba(10,10,12,.78)", white: "#ffffff", soft: "#d6d4cc", gold: "#ffd24a", green: "#a4f562", gem: "#6ff0e4", red: "#ff9c8c" };
const FACE = `600 8.6px ${LABEL}`;
export const span = (g, t) => { if (small(t)) return wide(t); g.save(); g.font = FACE; const w = g.measureText(t).width; g.restore(); return w; };
export const label = (g, t, x, y, colour) => { if (small(t)) return pix(g, t, Math.round(x), Math.round(y), colour); g.save(); g.font = FACE; g.fillStyle = colour; g.textBaseline = "alphabetic"; g.fillText(t, x, y + 7); g.restore(); };
/** Cut to so many large pixels */
export const cutTo = (g, t, w) => { t = `${t ?? ""}`.replace(/\s+/g, " ").trim(); if (t.length < 200 && span(g, t) <= w) return t; if (small(t.slice(0, 200))) { let n = 0, sum = 0; while (n < t.length && (sum += wide(t[n]) + 1) <= w - 7) n++; return `${t.slice(0, n).trimEnd()}...`; } g.save(); g.font = FACE; const s = fitted(g, t, w); g.restore(); return s; };
/** Words on a quiet dark ground: no shadow, no outline */
export const chip = (g, t, x, y, colour = INK.white) => { g.fillStyle = INK.ground; g.fillRect(x - 3, y - 2, span(g, t) + 6, 12); label(g, t, x, y, colour); };
export const art = (g, rows, pal, x, y) => { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (c) { g.fillStyle = `#${c}`; g.fillRect(x + i, y + j, 1, 1); } } };

export function createPaper() {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100), all = new Set(); let w = 1, h = 1, unit = 4, thin = 3, ratio = 1; const off = onFonts(() => { for (const s of all) s.stale(); });
  /** fine: with smaller pixels, for the names in the picture */ const sheet = (order = 10, fine = false) => {
    const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")); let map = null, key = null, box = [0, 0, 1, 1];
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = order; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    const s = {
      mesh, stale() { key = null; }, get box() { return box; }, get rect() { const k = (fine ? thin : unit) / ratio; return [box[0] * k, box[1] * k, (box[0] + box[2]) * k, (box[1] + box[3]) * k]; },
      at(x, y, W, H) { box = [Math.round(x), Math.round(y), Math.max(1, Math.round(W)), Math.max(1, Math.round(H))]; const k = fine ? thin : unit; mesh.position.set((box[0] + box[2] / 2) * k, h - (box[1] + box[3] / 2) * k, 0); mesh.scale.set(box[2] * k, box[3] * k, 1); mesh.visible = true; return s; },
      /** The same, but free to move by single pixels of the screen */ slide(dx, dy = 0) { mesh.position.x += Math.round(dx * unit); mesh.position.y -= Math.round(dy * unit); return s; },
      draw(name, fn) {
        const k = fine ? thin : unit, cw = box[2] * k, ch = box[3] * k, now = `${cw} ${ch} ${name}`; if (now === key) return s; key = now; if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter; mesh.material.map = map; mesh.material.needsUpdate = true; }
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.imageSmoothingEnabled = false; fn(g, box[2], box[3]); map.needsUpdate = true; return s;
      },
      hit: (x, y) => mesh.visible && inside(s.rect, x, y), show(on) { mesh.visible = !!on; return s; }, set alpha(a) { mesh.material.opacity = a; if (a < 0.01) mesh.visible = false; }, g, drop() { all.delete(s); scene.remove(mesh); map?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); },
    }; all.add(s); return s;
  };
  return { scene, camera, sheet, get w() { return Math.floor(w / unit); }, get h() { return Math.floor(h / unit); }, /** One large pixel in pixels of the window */ get step() { return unit / ratio; }, get fine() { return thin / ratio; }, get unit() { return unit; }, get ratio() { return ratio; },
    resize(W, H, r) { ratio = r; w = Math.round(W * r); h = Math.round(H * r); unit = Math.max(2, Math.round(Math.min(w / 494, (h * 0.262) / 76))); thin = Math.min(unit, Math.max(Math.round(unit * 0.68), Math.ceil(1.5 * r))); camera.right = w; camera.top = h; camera.updateProjectionMatrix(); for (const s of all) s.stale(); }, dispose() { off(); for (const s of [...all]) s.drop(); } };
}
