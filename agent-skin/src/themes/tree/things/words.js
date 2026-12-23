// The words of the things. One quiet style: light letters in a soft shade on bark and moss, dark letters on the sky. Never on a plate.
import { longest } from "../../../engine/fit.js";
import * as THREE from "three";
import { polyglot } from "../../../engine/fonts.js";
import { cut } from "../../../engine/script.js";
import { at, clamp, damp } from "./print.js";
export const FACE = "'National Park', 'Barlow Condensed', sans-serif";
const PX = 240; // pixels of a unit; one unit is 240 pixels high on a 3840 x 2160 screen
const plane = new THREE.PlaneGeometry(1, 1);
/** One line or several, drawn sharp for the largest screen. on: "bark" or "sky". */
export function createWords({ size = 0.27, on = "bark", weight = 600, order = 40, align = "left" } = {}) {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, premultipliedAlpha: false }), mesh = new THREE.Mesh(plane, mat), group = new THREE.Group(); group.add(mesh); mesh.renderOrder = order; mesh.frustumCulled = false; group.visible = false; let key = "", w = 0, h = 0, pad = 0;
  const lay = () => mesh.position.set(align === "left" ? w / 2 - pad : align === "right" ? pad - w / 2 : 0, 0, 0);
  return { group, get width() { return Math.max(0, w - pad * 2); }, get height() { return Math.max(0, h - pad * 2); }, get text() { return key; },
    say(text, { note = "", max = 60, wrap = 0, ink = null, back = 1, pool = 0 } = {}) {
      const k = `${text}|${note}|${ink}|${wrap}|${back}|${pool}`; if (k === key) return this; key = k; const px = size * PX, small = px * (pool ? 0.52 : 0.66); pad = size * (pool ? 1.15 : 1.05); g.font = `${weight} ${px}px ${FACE}`;
      const lines = wrap ? fold(g, text, wrap * PX) : [cut(`${text}`, max)], wide = Math.max(...lines.map((l) => g.measureText(l).width)); g.font = `${weight} ${small}px ${FACE}`; const wn = note ? g.measureText(note).width : 0;
      const cw = Math.ceil(Math.max(wide, wn) + pad * 2 * PX), ch = Math.ceil(lines.length * px * 1.22 + (note ? small * 1.3 : 0) + pad * 2 * PX), dark = on === "bark"; canvas.width = cw; canvas.height = ch; w = cw / PX; h = ch / PX; g.textBaseline = "middle"; g.textAlign = align === "center" ? "center" : align; const x = align === "left" ? pad * PX : align === "right" ? cw - pad * PX : cw / 2;
      const all = [...lines.map((l, i) => [l, px, pad * PX + (i + 0.5) * px * 1.22]), ...(note ? [[note, small, pad * PX + lines.length * px * 1.22 + small * 0.6]] : [])];
      // A calm darker place under words that stand on lively ground.
      if (pool) { g.save(); g.translate(cw / 2, ch / 2); g.scale(cw / 2, ch / 2); const k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(12,13,6,${pool})`); k.addColorStop(0.45, `rgba(12,13,6,${pool * 0.86})`); k.addColorStop(0.75, `rgba(12,13,6,${pool * 0.35})`); k.addColorStop(1, "rgba(12,13,6,0)"); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
      const pass = (blur, alpha, times) => { g.shadowColor = dark ? `rgba(14,15,7,${alpha})` : `rgba(246,247,244,${alpha})`; g.shadowBlur = blur * px; g.fillStyle = dark ? "rgba(14,15,7,.55)" : "rgba(246,247,244,.4)"; for (let i = 0; i < times; i++) for (const [t, s, y] of all) { g.font = `${weight} ${s}px ${FACE}`; g.fillText(t, x, y); } };
      if (back) { pass(0.85, 0.9, 3); pass(0.3, 0.8, 2); } g.shadowColor = "transparent"; g.shadowBlur = 0; g.fillStyle = ink ?? (dark ? "#fdf8e8" : "#1c2419"); for (const [t, s, y] of all) { g.font = `${weight} ${s}px ${FACE}`; g.fillText(t, x, y); }
      map.dispose(); map.needsUpdate = true; mesh.scale.set(w, h, 1); lay(); return this; },
    place(u, v, z = 0) { const p = at(u, v, z); group.position.set(...p); return this; }, alpha(a) { mat.opacity = a; group.visible = a > 0.01 && !!key; }, get shown() { return group.visible ? mat.opacity : 0; },
    get box() { const { x, y } = group.position, l = align === "left" ? x : align === "right" ? x - w + pad * 2 : x - (w - pad * 2) / 2, hh = (h - pad * 2) / 2; return [l / 16 + 0.5, 0.5 - (y + hh) / 9, (l + w - pad * 2) / 16 + 0.5, 0.5 - (y - hh) / 9]; },
    dispose() { map.dispose(); mat.dispose(); group.removeFromParent(); } };
}
/** Breaks a text into lines; words that are too long, and scripts without spaces, break anywhere. */
export const fold = (g, text, width) => { const out = []; for (const part of `${text}`.split("\n")) { let line = ""; for (const w of part.match(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]|[^\s\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]+\s*|\s+/g) ?? [""]) { let piece = w; if (line && g.measureText(line + piece.trimEnd()).width > width) { out.push(line.trimEnd()); line = ""; piece = piece.trimStart(); } while (g.measureText(piece.trimEnd()).width > width && [...piece].length > 1) { const all = [...piece], n = longest(Math.min(600, all.length), (k) => g.measureText(all.slice(0, k).join("")).width <= width); out.push(all.slice(0, n).join("")); piece = all.slice(n).join(""); } line += piece; } out.push(line.trimEnd()); } return out; };
/** Small names beside things: only the most wanted ones show, and they step aside for each other. want(id, text, u, v, rank) in each frame. */
export function createLabels({ most = 4 } = {}) {
  const group = new THREE.Group(), all = new Map(); let wanted = [], edge = [0, 1];
  return { group, /** what the window shows of the picture, from left to right: no name is cut off there */ within(l, r) { edge = [l, r]; }, want(id, text, u, v, rank = 1, opt = {}) { if (text) wanted.push({ id, text, u, v, rank, ...opt }); },
    update(dt, keep = []) {
      wanted.sort((a, b) => b.rank - a.rank); const taken = keep.filter(Boolean).map((b) => [...b]), on = new Set(); let n = 0;
      for (const q of wanted) { if (n >= most) break; let s = all.get(q.id); if (!s) { s = createWords({ size: q.size ?? 0.185, on: q.on ?? "bark", align: q.align ?? "center", order: 44 }); s.a = 0; all.set(q.id, s); group.add(s.group); } s.say(q.text, { note: q.note ?? "", max: q.most ?? 34 }); s.place(clamp(q.u, 0.03, 0.97), clamp(q.v, 0.03, 0.97)); const [l, , r] = s.box; s.group.position.x += (Math.max(0, edge[0] + 0.008 - l) - Math.max(0, r - edge[1] + 0.008)) * 16;
        for (let i = 0; i < 5; i++) { const b = s.box, o = taken.find((t) => t[0] < b[2] + 0.006 && t[2] > b[0] - 0.006 && t[1] < b[3] + 0.004 && t[3] > b[1] - 0.004); if (!o) break; s.group.position.y += (b[3] - o[1] + 0.006) * 9; } taken.push(s.box); on.add(q.id); n++; }
      for (const [id, s] of all) { s.a = damp(s.a, on.has(id) ? 1 : 0, 9, dt); s.alpha(s.a); if (s.a < 0.01 && !on.has(id) && all.size > 24) { s.dispose(); all.delete(id); } } wanted = []; }, get boxes() { return [...all].filter(([, s]) => s.a > 0.5).map(([id, s]) => ({ id, box: s.box })); }, dispose() { for (const s of all.values()) s.dispose(); all.clear(); } };
}
