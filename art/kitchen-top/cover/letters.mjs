// The name of the house, written with a pointed pen: broad where the hand pulls down, a hair where it goes up. The letters are ours, no font.
import { writeFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
// x-height 100, baseline 0. Every letter: paths of cubic curves, and how far the next one stands
export const L = {
  C: { w: 118, p: [[[104, -128], [92, -108, 74, -124, 82, -148], [92, -182, 136, -178, 134, -196], [130, -222, 84, -222, 50, -178], [14, -132, 4, -74, 16, -36], [30, 8, 80, 10, 118, -36]]] },
  h: { w: 116, p: [[[0, -36], [28, -76, 66, -150, 56, -192], [52, -214, 30, -204, 26, -164], [22, -112, 20, -54, 20, 0]], [[20, -34], [30, -76, 54, -104, 70, -100], [88, -96, 78, -56, 78, -26], [79, 6, 99, 0, 116, -36]]] },
  e: { w: 80, p: [[[0, -36], [26, -46, 58, -64, 57, -86], [56, -106, 30, -104, 19, -78], [6, -44, 14, 2, 42, 1], [58, 0, 70, -18, 80, -36]]] },
  z: { w: 96, p: [[[0, -36], [8, -76, 18, -106, 36, -98], [52, -90, 62, -86, 82, -102], [64, -62, 34, -28, 2, 0], [30, -26, 44, 14, 28, 52], [10, 92, -34, 92, -30, 62], [-24, 30, 60, 18, 130, -44]]] },
  l: { w: 58, p: [[[0, -36], [28, -76, 66, -150, 56, -192], [52, -214, 30, -204, 26, -164], [20, -110, 12, -40, 18, -16], [24, 8, 43, -6, 58, -36]]] },
  a: { w: 98, p: [[[66, -90], [48, -108, 18, -98, 9, -54], [0, -8, 26, 12, 48, -22], [58, -40, 66, -70, 70, -98]], [[70, -100], [64, -64, 58, -30, 62, -14], [68, 8, 85, -8, 98, -36]]] },
  u: { w: 108, p: [[[0, -36], [8, -62, 14, -86, 20, -100], [16, -62, 2, -4, 30, 0], [52, 2, 70, -42, 76, -98]], [[76, -100], [70, -64, 64, -30, 68, -14], [74, 8, 93, -8, 108, -36]]] },
  d: { w: 98, p: [[[66, -90], [48, -108, 18, -98, 9, -54], [0, -8, 26, 12, 48, -22], [58, -40, 66, -70, 70, -98]], [[44, -214], [66, -232, 98, -224, 88, -178], [76, -120, 58, -40, 62, -14], [68, 8, 85, -8, 98, -36]]] },
  E: { w: 80, p: [[[0, -36], [26, -46, 58, -64, 57, -86], [56, -106, 30, -104, 19, -78], [6, -44, 14, 2, 46, 1], [74, 0, 104, -26, 96, -46], [88, -60, 74, -48, 80, -30], [90, 6, 40, 42, -60, 50], [-150, 57, -220, 42, -296, 60], [-332, 70, -334, 90, -312, 88]]] },
};
const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
/** One stroke as polygons. broad, hair: how thick */
export const stroke = (path, put, broad, hair) => { const pts = []; let [x, y] = path[0]; for (const [a, b, c, d, e, f] of path.slice(1)) { for (let i = 0; i < 40; i++) { const t = i / 40; pts.push(put(bez(x, a, c, e, t), bez(y, b, d, f, t))); } x = e; y = f; } pts.push(put(x, y));
  const wide = pts.map((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], down = Math.max(0, dy / (Math.hypot(dx, dy) || 1)); return hair + (broad - hair) * down ** 1.5; }); for (let k = 0; k < 5; k++) for (let i = 1; i < wide.length - 1; i++) wide[i] = (wide[i - 1] + wide[i] * 2 + wide[i + 1]) / 4;
  let out = ""; pts.forEach(([a, b], i) => { out += `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${(wide[i] / 2).toFixed(2)}"/>`; if (i) { const [c, d] = pts[i - 1], l = Math.hypot(a - c, b - d) || 1, nx = -(b - d) / l, ny = (a - c) / l, r = wide[i - 1] / 2, s = wide[i] / 2; out += `<path d="M${c + nx * r} ${d + ny * r}L${a + nx * s} ${b + ny * s}L${a - nx * s} ${b - ny * s}L${c - nx * r} ${d - ny * r}Z"/>`; } }); return out; };
export const word = (text, x, y, k, { broad = 23, hair = 4.2, slant = 0.27, rise = 0 } = {}) => { let at = 0, out = ""; const c = Math.cos(rise), s = Math.sin(rise); for (const ch of text) { const g = L[ch], put = (a, b) => { const u = (at + a - b * slant) * k, v = b * k; return [x + u * c + v * s, y - u * s + v * c]; }; for (const p of g.p) out += stroke(p, put, broad * k, hair * k); at += g.w; } return { svg: out, wide: at * k }; };
export const svg = (w, h, body, ground = "#000") => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${ground}"/><g fill="#fff">${body}</g></svg>`;
export const png = (file, s) => { writeFileSync(`${file}.svg`, s); execFileSync("sips", ["-s", "format", "png", `${file}.svg`, "--out", `${file}.png`], { stdio: "ignore" }); };
if (process.argv[1].endsWith("letters.mjs")) { const r = 0.14; png("name", svg(1200, 900, word("Chez", 150, 380, 1.25, { rise: r }).svg + word("ClaudE", 150, 760, 1.35, { rise: r }).svg)); }
