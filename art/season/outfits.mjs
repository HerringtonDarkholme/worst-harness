// Her clothes and what she wears on her head, made to fit the present sprite: node art/season/outfits.mjs [maple haiku sonnet ... low goggles sun crown glasses]
// Every picture was painted over the same sprite, so the heads differ by a few pixels only. The shift is measured in small windows of the hair and the face, the picture
// is bent back by it (nothing below the shoulders moves), and where both then show the same thing the head of the present sprite is taken, so that all expressions fit.
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { cut, parts, read, smooth, write } from "./cut.mjs";

const root = resolve(import.meta.dirname, "../.."), from = join(root, "concepts/season"), art = join(from, "outfits"), to = join(root, "assets/season"), tmp = process.env.KEEP ?? join(tmpdir(), `outfits-${process.pid}`); mkdirSync(tmp, { recursive: true });
const only = process.argv.slice(2), doing = (n) => !only.length || only.includes(n), png = (n) => join(tmp, `${n}.png`), magick = (...a) => execFileSync("magick", a, { maxBuffer: 1 << 29 });
const webp = (file, name, q) => { execFileSync("cwebp", ["-quiet", "-m", "6", "-q", `${q}`, "-alpha_q", "90", file, "-o", join(to, `${name}.webp`)]); console.log(name, Math.round(statSync(join(to, `${name}.webp`)).size / 1024), "KB"); };
export const OUTFITS = { "kimono-maple": "maple", haiku: "haiku", sonnet: "sonnet", fable: "fable", "hanfu-red": "red", "hanfu-robe": "robe" };
export const HEAD = [280, 0, 480, 344]; // where accessories lie: x, y, width and height in the picture of 1024 x 1536
const W = 1024, H = 1536, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const base = read(join(from, "sprite-galgame.png")), lum = (p) => { const l = new Float32Array(p.w * p.h); for (let i = 0; i < l.length; i++) l[i] = p.d[i * 4] * 0.3 + p.d[i * 4 + 1] * 0.59 + p.d[i * 4 + 2] * 0.11; return l; }, L0 = lum(base);

/** The shift between the picture and the present sprite: [dx, dy] at every point. free(x, y): false where something new lies. */
function shift(p, free = () => true) {
  const L = lum(p), S = 20, R = 22, nodes = [], sad = (x, y, dx, dy, r, skip) => { let s = 0, n = 0; for (let v = -r; v <= r; v += skip) for (let u = -r; u <= r; u += skip) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H || X + dx < 0 || Y + dy < 0 || X + dx >= W || Y + dy >= H || !free(X, Y)) continue; s += Math.min(60, Math.abs(L0[Y * W + X] - L[(Y + dy) * W + X + dx])); n++; } return n > 30 ? s / n : 1e9; };
  let g = [0, 0], best = 1e18; for (let dy = -40; dy <= 40; dy += 1) for (let dx = -40; dx <= 40; dx += 1) { const s = sad(500, 230, dx, dy, 110, 9); if (s < best) { best = s; g = [dx, dy]; } }
  for (let y = 20; y <= 460; y += S) for (let x = 330; x <= 720; x += S) {
    let b = 1e18, at = null, sum = 0, n = 0; const v = new Map(); for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const s = sad(x, y, g[0] + dx, g[1] + dy, R, 3); if (s > 1e8) continue; v.set(`${dx} ${dy}`, s); sum += s; n++; if (s < b) { b = s; at = [dx, dy]; } }
    if (!at || Math.abs(at[0]) === 9 || Math.abs(at[1]) === 9) continue; const sharp = sum / n - b; if (sharp < 6 || b > 26) continue; const q = (a, m, c) => (a + c - 2 * m > 0.01 ? (a - c) / (2 * (a + c - 2 * m)) : 0), m = (a, c) => v.get(`${at[0] + a} ${at[1] + c}`) ?? b;
    nodes.push([x, y, g[0] + at[0] + q(m(-1, 0), b, m(1, 0)), g[1] + at[1] + q(m(0, -1), b, m(0, 1)), sharp / (b + 4)]);
  }
  const G = 16, gw = W / G + 1, gh = H / G + 1, D = new Float32Array(gw * gh * 2); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let sx = 0, sy = 0, sw = 1e-6; for (const [x, y, dx, dy, w] of nodes) { const e = ((x - i * G) ** 2 + (y - j * G) ** 2) / (2 * 26 ** 2); if (e > 14) continue; const k = w * Math.exp(-e); sx += dx * k; sy += dy * k; sw += k; } const calm = sw < 1e-4; D[(j * gw + i) * 2] = calm ? g[0] : sx / sw; D[(j * gw + i) * 2 + 1] = calm ? g[1] : sy / sw; }
  console.log("  shift", g.join(","), "windows", nodes.length, "left over", best.toFixed(1));
  return (x, y) => { const i = Math.min(gw - 2, Math.floor(x / G)), j = Math.min(gh - 2, Math.floor(y / G)), a = x / G - i, b = y / G - j, k = (j * gw + i) * 2, f = (o) => (D[k + o] * (1 - a) + D[k + 2 + o] * a) * (1 - b) + (D[k + gw * 2 + o] * (1 - a) + D[k + gw * 2 + 2 + o] * a) * b; return [f(0), f(1)]; };
}
/** Bent back onto the present sprite; `hold(y)` 1 .. 0 fades the shift out. */
function bend(p, d, hold) {
  const o = new Uint8ClampedArray(p.d), at = (x, y, c) => p.d[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + c], cub = (t) => [-0.5 * t + t * t - 0.5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, 0.5 * t + 2 * t * t - 1.5 * t ** 3, -0.5 * t * t + 0.5 * t ** 3];
  for (let y = 0; y < H; y++) { const k = hold(y); if (k <= 0) continue; for (let x = 0; x < W; x++) { const [dx, dy] = d(x, y), X = x + dx * k, Y = y + dy * k, i = Math.floor(X), j = Math.floor(Y), a = cub(X - i), b = cub(Y - j); for (let c = 0; c < 3; c++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += at(i + u - 1, j + v - 1, c) * a[u] * b[v]; o[(y * W + x) * 4 + c] = s; } } }
  return { w: W, h: H, d: o };
}
const blur = (m, r, w = W, h = H) => { const t = new Float32Array(m.length), o = new Float32Array(m.length); for (let n = 0; n < 2; n++) { const a = n ? o : m; for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) t[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += t[(y + r) * w + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x]; if (y >= 0) o[y * w + x] = s / (2 * r + 1); } } } return o; };
const apart = (p, r) => { const m = new Float32Array(W * H); for (let i = 0; i < W * H; i++) m[i] = Math.max(Math.abs(p.d[i * 4] - base.d[i * 4]), Math.abs(p.d[i * 4 + 1] - base.d[i * 4 + 1]), Math.abs(p.d[i * 4 + 2] - base.d[i * 4 + 2])); return blur(m, r); };
const jaw = (x) => 304 - Math.max(0, Math.abs(x - 505) - 6) * 0.62, inFace = (x, y) => ((x - 498) / 106) ** 2 + ((y - 223) / 98) ** 2 + (y > jaw(x) ? 9 : 0); // a little more than what the expressions cover, and never her neck

for (const [file, name] of Object.entries(OUTFITS)) if (doing(name)) {
  console.log(name); const p = read(join(art, `${file}.png`)), q = bend(p, shift(p, (x, y) => y < 330), (y) => 1 - step(330, 470, y)), far = apart(q, 7), o = new Uint8ClampedArray(q.d); let taken = 0, head = 0;
  const same = new Float32Array(W * H); for (let y = 0; y < 420; y++) for (let x = 0; x < W; x++) same[y * W + x] = inFace(x, y) < 1 ? 1 : (1 - step(16, 30, far[y * W + x])) * (1 - step(300, 400, y)) * (x > 440 && x < 580 && y > jaw(x) ? 0 : 1); const soft = blur(same, 2);
  for (let y = 0; y < 420; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = Math.max(soft[i], 1 - step(0.86, 1.05, inFace(x, y))); if (y < 300) { head++; taken += k; } for (let c = 0; c < 3; c++) o[i * 4 + c] = q.d[i * 4 + c] * (1 - k) + base.d[i * 4 + c] * k; }
  console.log("  the present head:", `${Math.round((taken / head) * 100)}%`); const out = { w: W, h: H, d: o }; write(out, png(`${name}-fit`));
  const c = cut(out, { trim: true }); write(c, png(name)); magick(png(name), "-filter", "Lanczos", "-resize", "150%", "-unsharp", "0x0.9+0.7+0.01", png(`${name}2`)); write(smooth(read(png(`${name}2`))), png(`${name}2`)); webp(png(`${name}2`), `sprite-${name}`, 86);
  // What moves in the wind: only what is hair in the present sprite and has the colour of hair here too. A red gown must not float.
  const m = { w: W, h: H, d: new Uint8ClampedArray(W * H * 4) }; for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0, hair = (d) => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; return r - b > 95 && g - b > (r - b) * 0.18 && g - b < (r - b) * 0.62 && r > 120; }, k = c.d[i * 4 + 3] > 128 && hair(base.d) && hair(c.d) && !(x > 470 && x < 690 && y > 640) ? 255 : 0; m.d.set([k, k, k, 255], i * 4); }
  write(m, png(`${name}-wind`), "-blur", "0x14", "-resize", "128x192!", "-colorspace", "Gray"); webp(png(`${name}-wind`), `wind-${name}`, 90);
}

// ---- what she wears on her head. Each one becomes a layer of its own over the head: what is new in the picture, cut along where it differs from the present sprite.
const [hx, hy, hw, hh] = HEAD, crop = (p) => { const d = new Uint8ClampedArray(hw * hh * 4); for (let y = 0; y < hh; y++) d.set(p.d.subarray(((y + hy) * W + hx) * 4, ((y + hy) * W + hx + hw) * 4), y * hw * 4); return { w: hw, h: hh, d }; }, near = [1, -1, hw, -hw];
const grow = (m, n) => { for (let k = 0; k < n; k++) { const o = m.slice(); for (let i = hw; i < m.length - hw; i++) if (!m[i] && (m[i - 1] || m[i + 1] || m[i - hw] || m[i + hw])) o[i] = 1; m = o; } return m; }, shrink = (m, n) => grow(m.map((v) => 1 - v), n).map((v) => 1 - v);
const pieces = (m, least) => { const seen = new Uint8Array(m.length), o = new Uint8Array(m.length); for (let s = 0; s < m.length; s++) if (m[s] && !seen[s]) { const l = [s]; seen[s] = 1; for (let k = 0; k < l.length; k++) for (const e of near) { const j = l[k] + e; if (j >= 0 && j < m.length && m[j] && !seen[j]) { seen[j] = 1; l.push(j); } } if (l.length >= least) for (const i of l) o[i] = 1; } return o; };
const layer = (p, m, name, soft = 1) => { const a = blur(Float32Array.from(m), soft, hw, hh), d = new Uint8ClampedArray(p.d); for (let i = 0; i < m.length; i++) d[i * 4 + 3] = Math.round(p.d[i * 4 + 3] * step(0.25, 0.85, a[i])); write({ w: hw, h: hh, d }, png(name), "-filter", "Lanczos", "-resize", "150%"); webp(png(name), `wear-${name}`, 88); };
const fitted = (file, free) => { const p = read(join(art, `${file}.png`)); return bend(p, shift(p, free), (y) => 1 - step(330, 470, y)); }, B = crop(base), Bcut = crop(cut(base, { trim: true })), dark = (d, i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
const differs = (c, r, t) => { const m = new Float32Array(hw * hh); for (let i = 0; i < m.length; i++) m[i] = Math.max(Math.abs(c.d[i * 4] - B.d[i * 4]), Math.abs(c.d[i * 4 + 1] - B.d[i * 4 + 1]), Math.abs(c.d[i * 4 + 2] - B.d[i * 4 + 2])); return Uint8Array.from(blur(m, r, hw, hh), (v) => (v > t ? 1 : 0)); };
// A layer has two halves: above, what is there now (with nothing where the sprite ends); below, in white, where it takes the place of what was there.
const wear = (c, m, name, soft = 1) => { const a = blur(Float32Array.from(m), soft, hw, hh), d = new Uint8ClampedArray(hw * hh * 8); d.set(c.d); for (let i = 0; i < m.length; i++) { const k = Math.round(255 * step(0.12, 0.8, a[i])); d.set([k, k, k, 255], (hw * hh + i) * 4); } write({ w: hw, h: hh, d: d.subarray(0, hw * hh * 4) }, png(`${name}-a`), "-filter", "Lanczos", "-resize", "150%"); write({ w: hw, h: hh, d: d.subarray(hw * hh * 4) }, png(`${name}-b`), "-filter", "Triangle", "-resize", "150%"); magick(png(`${name}-a`), png(`${name}-b`), "-background", "none", "-append", png(name)); webp(png(name), `wear-${name}`, 88); };
const both = (c) => { const m = differs(c, 1, 15); for (let i = 0; i < m.length; i++) if (Math.abs(c.d[i * 4 + 3] - Bcut.d[i * 4 + 3]) > 40) m[i] = 1; else if (c.d[i * 4 + 3] < 40) m[i] = 0; return m; }, within = (m, test) => { for (let i = 0; i < m.length; i++) if (!test(i % hw, (i / hw) | 0)) m[i] = 0; return m; };
if (doing("low")) { console.log("low"); const c = crop(cut(fitted("effort-low", (x, y) => x < 560 && y < 330), { trim: true })); wear(c, grow(pieces(grow(within(both(c), (x, y) => x > 278 && y > 36 && y < 327 && x < 412 && !(x < 322 && y > 160)), 1), 60), 2), "low"); }
if (doing("goggles")) { console.log("goggles"); const c = crop(cut(fitted("effort-goggles", (x, y) => y > 80 && y < 330), { trim: true })); wear(c, grow(pieces(shrink(grow(within(both(c), (x, y) => y < 104 && x > 92 && x < 330 && !(x > 280 && y > 58)), 3), 2), 300), 1), "goggles"); }
if (doing("crown")) { console.log("crown"); const c = crop(cut(fitted("hanfu-crown", (x, y) => y > 130 && y < 330 && x < 590), { trim: true })), one = pieces(Uint8Array.from({ length: hw * hh }, (_, i) => (c.d[i * 4 + 3] > 90 ? 1 : 0)), 3000), keep = grow(one, 2); for (let i = 0; i < keep.length; i++) if (!keep[i]) c.d[i * 4 + 3] = 0; /* no loose petals */ wear(c, grow(pieces(grow(within(both(c), (x, y) => y < 235 && (y < 150 || x < 62 || x > 384)), 1), 300), 1), "crown"); }
if (doing("sun")) {
  console.log("sun"); const q = crop(fitted("effort-sun", (x, y) => y > 130 && y < 330 && x > 400 && x < 600)), n = hw * hh, out = new Uint8Array(n), solid = grow(Uint8Array.from({ length: n }, (_, i) => (Bcut.d[i * 4 + 3] > 128 ? 1 : 0)), 46), list = [], wall = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const r = q.d[i * 4], b = q.d[i * 4 + 2]; wall[i] = dark(q.d, i) < 112 || (r < 190 && b < 90) ? 1 : 0; } // the painter's brown outline
  for (let i = 0; i < n; i++) if (!solid[i]) { out[i] = 1; list.push(i); } for (let k = 0; k < list.length; k++) for (const e of near) { const j = list[k] + e; if (j < 0 || j >= n || out[j] || wall[j] || (Math.abs(e) === 1 && Math.floor(j / hw) !== Math.floor(list[k] / hw))) continue; out[j] = 1; list.push(j); }
  const c = { w: hw, h: hh, d: new Uint8ClampedArray(q.d) }, hair = crop(cut(fitted("effort-low", (x, y) => x < 560 && y < 330))), hers = Uint8Array.from(out, (_, i) => (i % hw < 316 || i / hw > 150 ? Math.min(Bcut.d[i * 4 + 3], i % hw > 270 ? hair.d[i * 4 + 3] : 255) > 128 : 0) ? 1 : 0), open = grow(shrink(pieces(out.map((v) => 1 - v), 400), 2), 2), /* no thorns where a line of the halo meets it */ front = shrink(grow(pieces(open.map((v, i) => (v || hers[i] ? 1 : 0)), 400), 1), 1), a = blur(Float32Array.from(front), 1, hw, hh); for (let i = 0; i < n; i++) c.d[i * 4 + 3] = Math.round(255 * step(0.35, 0.9, a[i])); write(c, png("sun-front"));
  wear(c, grow(pieces(within(both(c), (x, y) => y < 176 && (y < 60 || x < 100 || x > 268 || y < 60 + Math.abs(x - 195) * 0.9)), 200), 1), "sun");
}
// Where her hair lies over her face: the frame of the glasses goes behind it. White: free. The irises have the colour of hair and are left out by their place.
if (doing("fringe")) {
  const m = new Float32Array(hw * hh), eye = (x, y) => ((x - 172) / 23) ** 2 + ((y - 215) / 19) ** 2 < 1 || ((x - 261) / 23) ** 2 + ((y - 199) / 19) ** 2 < 1; for (let i = 0; i < m.length; i++) { const x = i % hw, y = (i / hw) | 0, r = B.d[i * 4], b = B.d[i * 4 + 2]; m[i] = r - b > 88 && !eye(x, y) ? 1 : 0; }
  const a = blur(Float32Array.from(pieces(Uint8Array.from(m), 14)), 1, hw, hh), d = new Uint8ClampedArray(hw * hh * 4); for (let i = 0; i < m.length; i++) { const k = 255 * (1 - step(0.3, 0.7, a[i])); d.set([k, k, k, 255], i * 4); } write({ w: hw, h: hh, d }, png("fringe"), "-colorspace", "Gray"); webp(png("fringe"), "wear-fringe", 90);
}
// Subagents: one sheet for each model that has its own clothes. Cut by what hangs together, all in one scale, standing on one line.
if (doing("chibis")) for (const n of ["maple", "haiku", "sonnet", "fable"]) {
  const CELL = 320, list = parts(cut(read(join(art, `chibi-${n}.png`)), { loose: 22, hole: Infinity }), 4, 2), k = (CELL - 10) / Math.max(...list.map((p) => Math.max(p.w, p.h))), cells = list.map((p, i) => { const f = png(`chibi-${n}-${i}`), w = Math.round(p.w * k), h = Math.round(p.h * k); write(p, f, "-filter", "Lanczos", "-resize", `${w}x${h}!`, "-background", "none", "-gravity", "NorthWest", "-extent", `${CELL}x${CELL}-${Math.round((CELL - w) / 2)}-${CELL - h - 5}`); return f; });
  for (const r of [0, 1]) magick(...cells.slice(r * 4, r * 4 + 4), "-background", "none", "+append", png(`chibi-${n}-row${r}`)); magick(png(`chibi-${n}-row0`), png(`chibi-${n}-row1`), "-background", "none", "-append", png(`chibi-${n}`)); webp(png(`chibi-${n}`), `chibi-${n}`, 84);
}
// Small pictures for the list of models: her in the clothes of each, on one strip. Opus, Sonnet, Haiku (the maple kimono), Fable.
if (doing("list")) { magick(join(to, "sprite.webp"), png("opus2")); const four = ["opus", "sonnet", "maple", "fable"].map((n) => { const f = png(`${n}-small`); magick(png(`${n}2`), "-crop", "840x840+348+20", "+repage", "-filter", "Lanczos", "-resize", "144x144", f); return f; }); magick(...four, "-background", "none", "+append", png("list")); webp(png("list"), "outfit-list", 86); }
