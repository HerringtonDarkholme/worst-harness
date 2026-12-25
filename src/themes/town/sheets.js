// Sheets for words. They are laid over the finished picture in window pixels, so they are always sharp and nothing in the town can pass in front of them.
//   createPaper()  sheets as large as they are seen: .at(rect), .draw(key, fn), .hit(x, y)
import * as THREE from "three";
import { fitted, FAR, longest } from "../../engine/fit.js";
import { LABEL, onFonts, polyglot } from "../../engine/fonts.js";
import { breakLines, langOf, plain } from "../../engine/script.js";

/** The letters of the railway: signs, panel, menu and form. EVEN: the same in even cells, for the turning letters and what is typed. The board has its own hand, see chalk.js. */
export const FACE = LABEL, EVEN = "'Sometype Mono', 'IBM Plex Mono', monospace";
/** Enamel and paper. Every pair is at least 7 to 1. */
export const C = { cream: "#f6efdc", dark: "#17242c", quiet: "#3b403f", enamel: "#122d25", brass: "#c0913f", light: "#f6efdc", soft: "#d6cfbd", amber: "#f5cf78", red: "#96200f", green: "#17602f", blue: "#1d4f8c", black: "#1a1b1d", rust: "#8d3b10" };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;

export function createPaper() {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100), all = new Set(); let W = 1, H = 1, ratio = 1;
  const offFonts = onFonts(() => { for (const s of all) s.stale(); });
  /** Lays a plane of size one on a rectangle of the window. */
  const lay = (mesh, [a, b, c, d]) => { mesh.position.set((a + c) / 2, H - (b + d) / 2, 0); mesh.scale.set(Math.max(0.01, c - a), Math.max(0.01, d - b), 1); };
  const sheet = (order = 10) => {
    const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")); let map = null, key = null;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = order; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    const s = {
      mesh, canvas, g, poly: polyglot, box: [0, 0, 0, 0], /** The sheet is so much larger than what is drawn on it, on all sides. */ edge: 0, get plate() { const [a, b, c, d] = s.box, e = s.edge; return [a + e, b + e, c - e, d - e]; }, stale() { key = null; },
      /** Where it lies. The corner goes to a whole pixel of the screen, so that letters are not smeared over two. */
      at([a, b, c, d]) { const w = Math.max(1, Math.round((c - a) * ratio) / ratio), h = Math.max(1, Math.round((d - b) * ratio) / ratio); a = Math.round(a * ratio) / ratio; b = Math.round(b * ratio) / ratio; s.box = [a, b, a + w, b + h]; lay(mesh, s.box); mesh.visible = true; return s; },
      /** fn(g, w, h) draws in window pixels. It is only called when the key, the size or the sharpness is another one. */
      draw(name, fn) {
        const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], k = Math.max(1, ratio), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), id = `${cw} ${ch} ${name}`; if (id === key) return s; key = id;
        if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; mesh.material.map = map; mesh.material.needsUpdate = true; }
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / w, 0, 0, ch / h, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.textAlign = "left"; fn(g, w, h); map.needsUpdate = true; return s;
      },
      hit: (x, y) => mesh.visible && inside(s.box, x, y, -s.edge), show(on) { mesh.visible = on; return s; }, set alpha(a) { mesh.material.opacity = a; if (a < 0.01) mesh.visible = false; }, drop() { all.delete(s); scene.remove(mesh); map?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); },
    };
    all.add(s); return s;
  };
  return { scene, camera, sheet, lay, resize(w, h, r) { W = w; H = h; ratio = r; camera.right = w; camera.top = h; camera.updateProjectionMatrix(); }, get size() { return [W, H]; }, get ratio() { return ratio; }, dispose() { offFonts(); for (const s of [...all]) s.drop(); } };
}

/** Text in rows no wider than w. most: how many; what does not fit ends in three dots. */
export const rowsOf = (g, text, w, most = Infinity) => {
  const over = (t) => g.measureText(t).width > w, out = [];
  for (const para of String(text ?? "").split("\n")) {
    if (out.length > most) break;
    if (!plain(para)) { out.push(...breakLines(para, over, langOf(para))); continue; } let line = "";
    for (let word of para.split(/\s+/)) { if (out.length > most) break; while (word.length > 1 && out.length <= most && over(word.slice(0, FAR))) { const n = longest(Math.min(FAR, word.length) - 1, (k) => !over(word.slice(0, k))); if (line) { out.push(line); line = ""; } out.push(word.slice(0, n)); word = word.slice(n); } const next = line ? `${line} ${word}` : word; if (over(next) && line) { out.push(line); line = word; } else line = next; } out.push(line);
  }
  if (out.length <= most) return out; const rows = out.slice(0, most), last = `${rows[most - 1]} ${out[most]}`, t = fitted(g, last, w); rows[most - 1] = t.endsWith("…") ? t : fitted(g, `${rows[most - 1]}…`, w); return rows;
};

/** An enamel sign as it hangs in the room: a thick plate with a rounded brass rim, lit from the upper left, and its shadow on the wood. */
export const enamel = (g, x, y, w, h, { fill = C.enamel, rim = C.brass, ring = null, screws = false, round = Math.min(6, h * 0.17) } = {}) => {
  const box = (d, r = round) => { g.beginPath(); g.roundRect(x + d, y + d, w - 2 * d, h - 2 * d, Math.max(1, r - d)); }, e = clamp(h * 0.055, 1.2, 3), k = g.getTransform().a, /* a shadow does not follow the scale by itself */ slope = (a, b, c) => { const s = g.createLinearGradient(x, y, x + h * 0.5, y + h); s.addColorStop(0, a); s.addColorStop(0.5, b); s.addColorStop(1, c); return s; };
  g.save(); g.shadowColor = "rgba(0,0,0,.62)"; g.shadowBlur = e * 2.4 * k; g.shadowOffsetX = e * 0.9 * k; g.shadowOffsetY = e * 1.3 * k; g.fillStyle = "#3a2608"; box(0); g.fill(); g.restore(); // the thickness and what it throws
  const own = ring ?? rim; g.fillStyle = own; g.save(); g.beginPath(); g.roundRect(x, y, w, h - e * 0.45, round); g.fill(); g.fillStyle = slope("rgba(255,244,205,.85)", "rgba(255,255,255,0)", "rgba(40,20,0,.62)"); g.fill(); g.restore();
  g.fillStyle = "rgba(0,0,0,.55)"; box(e * 0.95); g.fill(); g.fillStyle = fill; box(e * 1.25); g.fill(); // a dark line where the enamel ends at the brass
  g.save(); box(e * 1.25); g.clip(); g.strokeStyle = "rgba(255,255,255,.30)"; g.lineWidth = e * 0.7; g.beginPath(); g.moveTo(x + round, y + e * 1.6); g.lineTo(x + w - round, y + e * 1.6); g.stroke(); g.strokeStyle = "rgba(0,0,0,.34)"; g.beginPath(); g.moveTo(x + round, y + h - e * 1.7); g.lineTo(x + w - round, y + h - e * 1.7); g.stroke(); g.restore(); // the raised middle: light at the top, shade below
  if (screws) for (const cx of [x + h * 0.27, x + w - h * 0.27]) { const r = Math.max(1.3, h * 0.075), cy = y + h * 0.5; g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.arc(cx + r * 0.3, cy + r * 0.45, r * 1.12, 0, 7); g.fill(); const s = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); s.addColorStop(0, "#fff3d0"); s.addColorStop(1, "#7a5a22"); g.fillStyle = s; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = "rgba(30,15,0,.7)"; g.lineWidth = Math.max(0.6, r * 0.32); g.beginPath(); g.moveTo(cx - r * 0.55, cy + r * 0.35); g.lineTo(cx + r * 0.55, cy - r * 0.35); g.stroke(); }
};
export const EDGE = 8; // so much room a sheet needs around a sign for its shadow: see s.edge
