// Cuts pictures out of an even background, for the anime theme. Uses ImageMagick (`magick`) to read and write.
//   import { read, cut, parts, write } from "./cut.mjs"
import { execFileSync } from "node:child_process";

export const read = (file, ...ops) => {
  const [w, h] = execFileSync("magick", [file, ...ops, "-format", "%w %h", "info:"], { encoding: "utf8" }).trim().split(" ").map(Number);
  return { w, h, d: new Uint8ClampedArray(execFileSync("magick", [file, ...ops, "-depth", "8", "rgba:-"], { maxBuffer: 1 << 29 })) };
};
export const write = ({ w, h, d }, file, ...ops) => execFileSync("magick", ["-size", `${w}x${h}`, "-depth", "8", "rgba:-", ...ops, file], { input: Buffer.from(d.buffer, d.byteOffset, d.length), maxBuffer: 1 << 29 });

const NEAR4 = (w) => [1, -1, w, -w];
// The background is what is connected to the edge and close to its colour, and larger patches of the very same colour that are closed in by hair.
// At its border every pixel is a mixture; the share and the clean colour are worked out from the nearest pixel that is surely inside.
export function cut(img, { loose = 13, tight = 5, hole = 24, trim = false } = {}) {
  const { w, h, d } = img, n = w * h, B = [0, 0, 0]; let m = 0;
  for (let x = 0; x < w; x += 3) for (const y of [2, 3, 4]) { const i = (y * w + x) * 4; if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 12) { B[0] += d[i]; B[1] += d[i + 1]; B[2] += d[i + 2]; m++; } } for (const k of [0, 1, 2]) B[k] /= m;
  const far = (i) => Math.max(Math.abs(d[i * 4] - B[0]), Math.abs(d[i * 4 + 1] - B[1]), Math.abs(d[i * 4 + 2] - B[2])), grey = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const out = new Uint8Array(n), stack = [], push = (i) => { if (!out[i] && far(i) < loose && grey(i) < 9) { out[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push(n - 1 - x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) { const i = stack.pop(), x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
  const seen = new Uint8Array(n); for (let s = 0; s < n; s++) if (!out[s] && !seen[s] && far(s) < tight && grey(s) < 7) { const list = [s]; seen[s] = 1; for (let k = 0; k < list.length; k++) for (const o of NEAR4(w)) { const j = list[k] + o; if (j >= 0 && j < n && !seen[j] && !out[j] && far(j) < loose && grey(j) < 9) { seen[j] = 1; list.push(j); } } if (list.length >= hole) for (const i of list) out[i] = 1; }
  // Distance from the background, up to 3 pixels.
  const dist = new Uint8Array(n).fill(9); let ring = []; for (let i = 0; i < n; i++) if (out[i]) dist[i] = 0; for (let i = 0; i < n; i++) if (!out[i]) for (const o of NEAR4(w)) if (out[i + o]) { dist[i] = 1; ring.push(i); break; }
  for (let k = 2; k <= 3; k++) { const next = []; for (const i of ring) for (const o of NEAR4(w)) if (dist[i + o] === 9) { dist[i + o] = k; next.push(i + o); } ring = next; }
  const r = new Uint8ClampedArray(d); for (let i = 0; i < n; i++) {
    if (out[i]) { r[i * 4 + 3] = 0; continue; } if (dist[i] > 2) continue; const x = i % w, y = (i / w) | 0; let F = null, best = 1e9;
    for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (dist[j] < 3) continue; const e = u * u + v * v; if (e < best) { best = e; F = j; } }
    if (F === null) { let top = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const j = (y + v) * w + x + u; if (j < 0 || j >= n || out[j]) continue; const f = far(j); if (f > top) { top = f; F = j; } } if (F === null) continue; } // a thin strand: its strongest colour nearby
    let up = 0, down = 0; for (const k of [0, 1, 2]) { const a = d[F * 4 + k] - B[k]; up += (d[i * 4 + k] - B[k]) * a; down += a * a; } const a = Math.min(1, Math.max(0, up / Math.max(60, down)));
    if (a < 0.97) for (const k of [0, 1, 2]) r[i * 4 + k] = a < 0.12 ? d[F * 4 + k] : Math.min(255, Math.max(0, B[k] + (d[i * 4 + k] - B[k]) / a)) * 0.5 + d[F * 4 + k] * 0.5; r[i * 4 + 3] = Math.round(a * 255);
  }
  // trim: the painter's light rim was made for the grey background. The outermost pixels take the colour of the hair beside them, and the edge is softened inwards.
  if (trim) {
    const was = new Uint8ClampedArray(r); for (let i = 0; i < n; i++) if (!out[i] && dist[i] <= 3) {
      const x = i % w, y = (i / w) | 0; if (Math.min(was[i * 4], was[i * 4 + 1], was[i * 4 + 2]) > 140) { let best = 1e9, F = -1; for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const X = x + u, Y = y + v, j = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || out[j] || d[j * 4] - d[j * 4 + 2] < 95) continue; const e = u * u + v * v; if (e < best) { best = e; F = j; } } if (F >= 0) for (const k of [0, 1, 2]) r[i * 4 + k] = was[i * 4 + k] * 0.25 + d[F * 4 + k] * 0.75; }
      let s = 0, c = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = u || v ? 1 : 2; s += was[(Y * w + X) * 4 + 3] * k; c += k; } const a = s / c / 255, t = Math.min(1, Math.max(0, (a - 0.3) / 0.62)); r[i * 4 + 3] = Math.round(255 * Math.min(was[i * 4 + 3] / 255 + 0.15, t));
    }
  }
  for (let i = 0; i < n; i++) if (out[i]) { let c = 0; const s = [0, 0, 0]; for (const o of [...NEAR4(w), w + 1, w - 1, -w + 1, -w - 1]) { const j = i + o; if (j >= 0 && j < n && !out[j]) { c++; for (const k of [0, 1, 2]) s[k] += r[j * 4 + k]; } } for (const k of [0, 1, 2]) r[i * 4 + k] = c ? s[k] / c : 0; } // colour goes on under the edge
  return { w, h, d: r };
}
// Splits a sheet of cut-out figures into cells: loose bits (sparks, drops) go with the figure whose cell they are in.
export function parts(img, across, down, least = 30) {
  const { w, h, d } = img, n = w * h, mark = new Uint8Array(n), cells = Array.from({ length: across * down }, () => ({ list: [], x0: 1e9, y0: 1e9, x1: 0, y1: 0 }));
  for (let s = 0; s < n; s++) if (!mark[s] && d[s * 4 + 3] > 8) { const list = [s]; mark[s] = 1; let sx = 0, sy = 0; for (let k = 0; k < list.length; k++) { const i = list[k]; sx += i % w; sy += (i / w) | 0; for (const o of [...NEAR4(w), w + 1, w - 1, -w + 1, -w - 1]) { const j = i + o; if (j >= 0 && j < n && !mark[j] && d[j * 4 + 3] > 8) { mark[j] = 1; list.push(j); } } } if (list.length < least) continue;
    const cellOf = (x, y) => cells[Math.min(down - 1, Math.floor((y / h) * down)) * across + Math.min(across - 1, Math.floor((x / w) * across))]; let l = w, r = 0, t = h, b = 0; for (const i of list) { const x = i % w, y = (i / w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const joined = r - l > (w / across) * 1.25 || b - t > (h / down) * 1.25, home = cellOf(sx / list.length, sy / list.length); // two figures that touch are parted along the line between their cells
    for (const i of list) { const x = i % w, y = (i / w) | 0, c = joined ? cellOf(x, y) : home; c.list.push(i); c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); } }
  return cells.map((c) => { const W = c.x1 - c.x0 + 1, H = c.y1 - c.y0 + 1, o = new Uint8ClampedArray(W * H * 4); for (const i of c.list) { const j = (((i / w) | 0) - c.y0) * W + (i % w) - c.x0; for (let k = 0; k < 4; k++) o[j * 4 + k] = d[i * 4 + k]; } return { w: W, h: H, d: o }; });
}

// The last step at the final size: an outline without stair steps. The alpha is blurred and made steep again, which rounds the steps off,
// and near the outline the colour comes from pixels further inside, so that no rim of the old background is left.
export function smooth({ w, h, d }, { wide = 1.5, from = 0.42, to = 0.84, inside = 2 } = {}) {
  const n = w * h, half = Math.ceil(wide * 2.5), k = Array.from({ length: half * 2 + 1 }, (_, i) => Math.exp(-((i - half) ** 2) / (2 * wide * wide))), sum = k.reduce((a, b) => a + b);
  const blur = (src) => { const mid = new Float32Array(n), out = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -half; j <= half; j++) v += src[y * w + Math.min(w - 1, Math.max(0, x + j))] * k[j + half]; mid[y * w + x] = v / sum; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -half; j <= half; j++) v += mid[Math.min(h - 1, Math.max(0, y + j)) * w + x] * k[j + half]; out[y * w + x] = v / sum; } return out; };
  const a = Float32Array.from({ length: n }, (_, i) => d[i * 4 + 3] / 255), soft = blur(a), r = new Uint8ClampedArray(d), core = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let low = 1; for (let v = -inside; v <= inside && low; v++) for (let u = -inside; u <= inside; u++) { const X = Math.min(w - 1, Math.max(0, x + u)), Y = Math.min(h - 1, Math.max(0, y + v)); if (a[Y * w + X] < 0.98) { low = 0; break; } } core[y * w + x] = low; }
  const near = blur(core), tint = [0, 1, 2].map((c) => blur(Float32Array.from({ length: n }, (_, i) => core[i] * d[i * 4 + c])));
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, Math.max(0, (soft[i] - from) / (to - from))); r[i * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t));
    if (!core[i] && near[i] > 0.004) { const m = Math.min(1, (1 - soft[i]) * 3.2); for (const c of [0, 1, 2]) r[i * 4 + c] = d[i * 4 + c] * (1 - m) + (tint[c][i] / near[i]) * m; }
  }
  return { w, h, d: r };
}
