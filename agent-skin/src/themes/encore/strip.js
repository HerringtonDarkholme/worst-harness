// A strip of masking tape, made point by point at the size it is seen, tilt included, so nothing is stretched or blurred: thin creped paper, torn off by hand at both ends, pressed down with a thumb. No two are alike; one with the same seed is always the same.
//   ink: what is written on it, as a mask of the same size. It sinks in: more in the valleys of the paper, less on its ridges, and it runs a little along the fibres.
// The light comes from above and a little from the left, as on everything on the case.
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), step = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const N = 256, table = new Float32Array(N * N); { let s = 20731; for (let i = 0; i < N * N; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; table[i] = s / 4294967296; } }
const hash = (i, j, s) => table[(((j + s * 57) & 255) << 8) | ((i + s * 131) & 255)];
const soft = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j, s), q = hash(i, j + 1, s); return mix(p + (hash(i + 1, j, s) - p) * a, q + (hash(i + 1, j + 1, s) - q) * a, b) - 0.5; };
export const MARGIN = 0.22; // room round the strip for its shadow and its loose fibres, as a share of its height

/** W, H: the picture. cx, cy, w, h: the strip in it, all in real pixels. age 0..1: how dark and dirty. fold: where it goes over an edge, 0..1 from above, or null. lift: which corner stands off, 0..3, or null. Gives the points of an ImageData. */
export function strip(W, H, cx, cy, w, h, { seed = 1, tilt = 0, age = 0.4, fold = null, lift = null, light = 0, ink = null, inkColor = [18, 13, 9] } = {}) {
  const n = W * H, high = new Float32Array(n), body = new Float32Array(n), ridge = new Float32Array(n), out = new Uint8ClampedArray(n * 4), mm = h / 25, ct = Math.cos(tilt), st = Math.sin(tilt); // mm: pixels for a millimetre of a strip 25 mm wide
  const r = (k) => hash(k, 91, seed), slant = [(r(1) - 0.5) * 0.30, (r(2) - 0.5) * 0.30], creases = Array.from({ length: 1 + Math.floor(r(3) * 3) }, (_, i) => { const a = (r(10 + i) < 0.5 ? 1 : -1) * (0.25 + r(20 + i) * 0.9), end = r(80 + i) < 0.6; return { x: end ? (r(30 + i) < 0.5 ? h * 0.35 : w - h * 0.35) : w * (0.2 + 0.6 * r(30 + i)), y: h * r(40 + i), c: Math.cos(a), s: Math.sin(a), long: h * (0.35 + r(50 + i) * 0.8), wide: mm * (0.55 + r(60 + i) * 0.7), up: 0.25 + r(70 + i) * 0.45 }; });
  const tear = (side, y) => { const t = y / h; return (side ? 1 : -1) * ((t - 0.5) * slant[side] * h + soft(y / (h * 0.42), side * 9, seed + 5) * h * 0.18 + soft(y / (mm * 2.4), side * 9 + 3, seed + 6) * mm * 1.7 + soft(y / (mm * 0.8), side * 9 + 5, seed + 7) * mm * 0.9); }, from = h * 0.10, to = w - h * 0.10; // how far each end reaches out, beyond its middle
  const corner = lift === null ? null : { x: lift % 2 ? w - h * 0.04 : h * 0.04, y: lift < 2 ? 0 : h, r: h * (0.34 + r(4) * 0.16) }, m = h * MARGIN, u_ = (px, py) => (px - cx) * ct + (py - cy) * st + w / 2, v_ = (px, py) => (py - cy) * ct - (px - cx) * st + h / 2;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = u_(px + 0.5, py + 0.5), y = v_(px + 0.5, py + 0.5); if (y < -m || y > h + m || x < -m || x > w + m) continue; const i = py * W + px, inner = x > h * 0.6 && x < w - h * 0.6; let ends = 1;
    if (!inner) { const fray = 0.55 + soft(x / (mm * 0.55), y / (mm * 0.28), seed + 8) * 1.7, L = from + tear(0, y), R = to + tear(1, y); ends = Math.min(step(L - mm * 0.6 * fray - 0.3, L + mm * 0.5 * fray + 0.5, x), 1 - step(R - mm * 0.5 * fray - 0.5, R + mm * 0.6 * fray + 0.3, x)); }
    body[i] = ends * clamp(y - soft(x / (mm * 6), 1, seed + 2) * mm * 0.30 + 0.5) * clamp(h + soft(x / (mm * 6), 2, seed + 3) * mm * 0.30 - y + 0.5);
    // the paper: ridges across the strip, bumps where it does not stick, creases
    const fine = soft(x / (mm * 0.34), y / (mm * 3.2), seed + 11); ridge[i] = fine; let z = (fine * 0.62 + soft(x / (mm * 0.62), y / (mm * 5.5), seed + 12) * 0.55 + soft(x / (mm * 0.3), y / (mm * 0.3), seed + 13) * 0.22) * mm * 0.115 + soft(x / (h * 0.75), y / (h * 0.42), seed + 14) * mm * 0.75;
    for (const c of creases) { const dx = x - c.x, dy = y - c.y, along = dx * c.c + dy * c.s; if (Math.abs(along) > c.long) continue; const k = (dy * c.c - dx * c.s + soft(along / (mm * 4.5), 4, seed + 15) * mm * 1.6) / c.wide; if (k < -3 || k > 5) continue; z += (Math.exp(-k * k) - 0.4 * Math.exp(-(k - 1.7) * (k - 1.7))) * mm * 0.40 * c.up * (1 - step(c.long * 0.2, c.long, Math.abs(along))); }
    if (corner) { const d = clamp(1 - (Math.abs(x - corner.x) + Math.abs(y - corner.y)) / corner.r); z += d * d * mm * 3.4; } high[i] = z;
  }
  const e = Math.max(1, Math.round(mm * 0.22));
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = u_(px + 0.5, py + 0.5), y = v_(px + 0.5, py + 0.5); if (y < -m || y > h + m || x < -m || x > w + m) continue; const i = py * W + px, a = body[i], o = i * 4; let sh = 0;
    if (a < 0.996) { const off = corner ? clamp(1.15 - (Math.abs(x - corner.x) + Math.abs(y - corner.y)) / corner.r) : 0, d = mm * (0.75 + 2.6 * off); for (let k = 1; k <= 4; k++) { const yy = Math.round(py - (d * k) / 4), xx = Math.round(px - (d * 0.35 * k) / 4); if (yy >= 0 && xx >= 0) sh += body[yy * W + xx] / 4; } sh = clamp(sh * (0.66 - 0.12 * off)); } // its shadow: thin and dark where it lies flat, wider under the corner that stands off
    if (a < 0.004) { out[o] = 6; out[o + 1] = 4; out[o + 2] = 3; out[o + 3] = sh * 255; continue; }
    const zx = (high[i + (px + e < W ? e : 0)] - high[i - (px >= e ? e : 0)]) / (2 * e), zy = (high[i + (py + e < H ? e * W : 0)] - high[i - (py >= e ? e * W : 0)]) / (2 * e), t = y / h, fromEnd = Math.min(x - from, to - x) / h;
    let lit = 1 + clamp(zy * 1.3 + zx * 0.5, -0.34, 0.30) + (0.5 - t) * 0.07; if (fold !== null) lit *= mix(1.16, 0.96, step(fold - 0.05, fold + 0.10, t)) + 0.20 * Math.exp(-(((t - fold) / 0.045) ** 2));
    const dirt = age * (0.08 + 0.30 * step(0.35, 0.95, soft(x / (h * 0.8), y / (h * 0.5), seed + 21) + 0.5)), edge = Math.min(y, h - y) / (mm * 0.8), rim = edge < 5 ? Math.exp(-Math.max(0, edge)) * (0.14 + 0.5 * age) * (0.55 + soft(x / (mm * 2.2), 7, seed + 22)) : 0, thin = fromEnd < 0.3 ? 1 - step(0.02, 0.16, fromEnd + soft(y / (mm * 1.1), 6, seed + 25) * 0.12) : 0; // thin: where it tore, the paper is lighter
    lit = lit * (1 + soft(x / (mm * 1.5), y / (mm * 0.22), seed + 23) * 0.075 + soft(x / (mm * 0.25), y / (mm * 0.25), seed + 24) * 0.05 + light * 0.13) + thin * 0.08; let R = mix(184, 140, dirt * 1.7) * lit * (1 - rim * 0.55), G = mix(152, 106, dirt * 1.8) * lit * (1 - rim * 0.62), B = mix(113, 70, dirt * 1.9) * lit * (1 - rim * 0.70);
    if (ink) { const b = ink[i], near = b < 0.99 ? (px > 0 ? ink[i - 1] : 0) + (px + 1 < W ? ink[i + 1] : 0) + (py > 0 ? ink[i - W] : 0) + (py + 1 < H ? ink[i + W] : 0) : 0; if (b + near > 0.004) { const k = clamp(b + near * 0.05 * (1 - b)) * clamp(0.97 - Math.max(0, ridge[i]) * 0.26 + soft(x / (h * 0.35), y / (h * 0.35), seed + 31) * 0.09, 0, 0.985), q = 0.75 + 0.45 * lit; R = mix(R, inkColor[0] * q, k); G = mix(G, inkColor[1] * q, k); B = mix(B, inkColor[2] * q, k); } }
    const A = a * mix(0.985, 0.90, thin), under = sh * (1 - A), all = A + under; out[o] = (R * A + 6 * under) / all; out[o + 1] = (G * A + 4 * under) / all; out[o + 2] = (B * A + 3 * under) / all; out[o + 3] = all * 255;
  }
  return out;
}
