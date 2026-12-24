// Small helpers for the things.
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const part = ([a, b, c, d], [x0, y0, x1, y1]) => [a + (c - a) * x0, b + (d - b) * y0, a + (c - a) * x1, b + (d - b) * y1];
export const hit = (r, x, y, by = 0) => !!r && x > r[0] - by && x < r[2] + by && y > r[1] - by && y < r[3] + by;
/** The size of a letter: `px` points of the picture, but never so small that it cannot be read. */
export const size = (L, px, least = 11.5) => Math.max(least, px * L.u);
/** Digits of seven short bars, as on an old clock. Returns where the next one begins. Bars that are off can still be seen a little. */
const ON = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgecd", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "" };
export const segments = (g, text, x, y, h, on = "#ff3b26", off = "rgba(255,59,38,.07)") => {
  const w = h * 0.52, t = h * 0.105, lean = -0.10, seg = { a: [0, 0, w, 0], g: [0, h / 2, w, h / 2], d: [0, h, w, h], f: [0, 0, 0, h / 2], b: [w, 0, w, h / 2], e: [0, h / 2, 0, h], c: [w, h / 2, w, h] }; g.save(); g.lineCap = "butt";
  for (const c of text) {
    if (c === ":" || c === ".") { g.fillStyle = on; for (const k of c === ":" ? [0.30, 0.72] : [1]) { g.beginPath(); g.arc(x + t * 0.6 + (h - h * k) * -lean, y + h * k, t * 0.75, 0, 7); g.fill(); } x += t * 3.6; continue; } const lit = ON[c] ?? "";
    for (const [n, [x0, y0, x1, y1]] of Object.entries(seg)) { const X = (px, py) => x + px + (h - py) * -lean, len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, m = t * 0.62; g.strokeStyle = g.fillStyle = lit.includes(n) ? on : off; const a = [x0 + ux * m, y0 + uy * m], b = [x1 - ux * m, y1 - uy * m], half = t * 0.46; g.beginPath(); g.moveTo(X(a[0], a[1]), y + a[1]); for (const [p, q] of [[a[0] + ux * half + uy * half, a[1] + uy * half + ux * half], [b[0] - ux * half + uy * half, b[1] - uy * half + ux * half], [b[0], b[1]], [b[0] - ux * half - uy * half, b[1] - uy * half - ux * half], [a[0] + ux * half - uy * half, a[1] + uy * half - ux * half]]) g.lineTo(X(p, q), y + q); g.closePath(); g.fill(); }
    x += w + h * 0.26;
  }
  g.restore(); return x;
};
