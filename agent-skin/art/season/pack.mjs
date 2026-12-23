// Makes assets/season/ out of the drawn pictures: node art/season/pack.mjs [faces folder] [plates folder]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { cut, parts, read, smooth, write } from "./cut.mjs";

const root = resolve(import.meta.dirname, "../.."), from = join(root, "concepts/season"), to = join(root, "assets/season"), art = join(import.meta.dirname, "source"), tmp = join(tmpdir(), `season-${process.pid}`);
mkdirSync(to, { recursive: true }); mkdirSync(tmp, { recursive: true }); mkdirSync(join(root, "assets/loading"), { recursive: true });
const only = process.argv.slice(2), doing = (n) => !only.length || only.includes(n);
const webp = (png, name, q, ...more) => { execFileSync("cwebp", ["-quiet", "-m", "6", "-q", `${q}`, "-alpha_q", "90", ...more, png, "-o", join(to, `${name}.webp`)]); console.log(name, Math.round(statSync(join(to, `${name}.webp`)).size / 1024), "KB"); };
const magick = (...a) => execFileSync("magick", a, { maxBuffer: 1 << 29 }), png = (n) => join(tmp, `${n}.png`);

if (doing("sprite")) {
  const c = cut(read(join(from, "sprite-galgame.png")), { trim: true }); write(c, png("sprite")); magick(png("sprite"), "-filter", "Lanczos", "-resize", "150%", "-unsharp", "0x0.9+0.7+0.01", png("sprite2")); write(smooth(read(png("sprite2"))), png("sprite2")); webp(png("sprite2"), "sprite", 88);
  // What moves in the wind: hair, sash and tassels, by their colour, softened. Skin and dress hold still.
  const m = { w: c.w, h: c.h, d: new Uint8ClampedArray(c.d.length) }; for (let i = 0; i < c.w * c.h; i++) { const [r, g, b, a] = c.d.subarray(i * 4, i * 4 + 4), k = a > 128 && r - b > 95 ? 255 : 0; m.d.set([k, k, k, 255], i * 4); }
  write(m, png("wind"), "-blur", "0x14", "-resize", "128x192!", "-colorspace", "Gray"); webp(png("wind"), "wind", 90);
}
// Expressions: the program lays them over the sprite, so each is moved until its hair fits the hair of the original (a few pixels at the most).
export const FACES = ["talk", "closed", "think", "pout", "read", "joy", "focus", "ask"], MORE = ["oh", "shy", "yawn", "wink", "sleepy", "down", "soft", "side"]; // the second sheet: how she answers when she is touched
// The mouths she speaks with: only the piece around the mouth, 200 x 112 of the 1080 x 1080 face at 464,759. The skin around each is brought to the colour of the present one.
if (doing("faces-lips")) {
  const [X, Y, W, H] = [464, 759, 200, 112], piece = (file, dx = 0, dy = 0) => read(file, "-resize", "1080x1080!", "-crop", `${W}x${H}+${X + dx}+${Y + dy}`, "+repage"), ring = (x, y) => { const d = ((x - 100) / 84) ** 2 + ((y - 56) / 46) ** 2; return d > 0.62 && d < 1.05; }, base = piece(join(art, "face-closed.png")), whole = read(join(art, "face-base.png")), rows = [], lum = (p, x, y) => { const i = (y * p.w + x) * 4; return p.d[i] * 0.3 + p.d[i + 1] * 0.6 + p.d[i + 2] * 0.1; };
  for (const set of ["", "s-"]) { const list = []; for (const n of ["half", "a", "i", "u", "e", "o"]) { const file = join(art, `mouth-${set}${n}.png`), all = read(file, "-resize", "1080x1080!"); let best = 1e18, at = [0, 0]; for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) { let s = 0; for (let y = 440; y < 940; y += 9) for (let x = 330; x < 860; x += 7) if (Math.abs(x - 564) > 90 || Math.abs(y - 815) > 50) s += Math.abs(lum(all, x + dx, y + dy) - lum(whole, x, y)); if (s < best) { best = s; at = [dx, dy]; } }
    const p = piece(file, ...at), off = [0, 0, 0]; let c = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ring(x, y)) { const i = (y * W + x) * 4; for (let k = 0; k < 3; k++) off[k] += base.d[i + k] - p.d[i + k]; c++; } for (let i = 0; i < p.d.length; i++) if (i % 4 < 3) p.d[i] += off[i % 4] / c; console.log(`mouth ${set}${n} moved by`, at.join(","), "skin", off.map((v) => (v / c).toFixed(1)).join(" ")); const f = png(`mouth-${set}${n}`); write(p, f, "-resize", "150x84!"); list.push(f); } const r = png(`mouths${set}`); magick(...list, "+append", r); rows.push(r); }
  magick(...rows, "-append", png("faces-lips")); webp(png("faces-lips"), "faces-lips", 95);
}
for (const [sheet, names] of [["faces", FACES], ["faces-2", MORE]]) if (doing(sheet)) {
  const base = read(join(art, "face-base.png")), list = [], W = 480, H = 420, lum = (p, x, y) => { const i = (y * p.w + x) * 4; return p.d[i] * 0.3 + p.d[i + 1] * 0.6 + p.d[i + 2] * 0.1; };
  for (const name of names) {
    const file = join(art, `face-${name}.png`); if (!existsSync(file)) { console.warn("missing", file); continue; } const p = read(file, "-resize", "1080x1080!"); let best = 1e18, at = [0, 0];
    for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { let s = 0; for (let y = 60; y < 420; y += 9) for (let x = 200; x < 860; x += 7) s += Math.abs(lum(p, x + dx, y + dy) - lum(base, x, y)); if (s < best) { best = s; at = [dx, dy]; } }
    console.log(name, "moved by", at.join(","), "left over", (best / (40 * 95)).toFixed(1)); magick(file, "-resize", "1080x1080!", "-crop", `640x560+${200 + at[0]}+${400 + at[1]}`, "+repage", "-resize", `${W}x${H}!`, png(`face-${name}`)); list.push(png(`face-${name}`));
  }
  const rows = []; for (let i = 0; i < list.length; i += 4) { const r = png(`row${i}`); magick(...list.slice(i, i + 4), "+append", r); rows.push(r); } magick(...rows, "-append", png(sheet)); webp(png(sheet), sheet, 90);
}
if (doing("chibi")) {
  const CELL = 320, sheet = [["chibi-tools", 4, 3], ["chibi-helpers", 4, 2], ["chibi-run", 4, 2], ["chibi-with-clawd", 4, 2]], cells = [];
  for (const [file, a, b] of sheet) {
    const list = parts(cut(read(join(from, `${file}.png`)), { loose: 22, hole: Infinity }), a, b), run = file === "chibi-run", k = run ? (CELL - 8) / Math.max(...list.map((p) => Math.max(p.w, p.h))) : 0;
    list.forEach((p, i) => {
      const f = png(`${file}-${i}`), scale = run ? k : Math.min((CELL - 8) / p.w, (CELL - 8) / p.h), w = Math.round(p.w * scale), h = Math.round(p.h * scale); let x = Math.round((CELL - w) / 2);
      if (run) { let r = 0; for (let y = 0; y < p.h * 0.33; y++) for (let u = p.w - 1; u > r; u--) if (p.d[(y * p.w + u) * 4 + 3] > 128) { r = u; break; } x = Math.round(CELL * 0.86 - r * scale); x = Math.max(2, Math.min(CELL - w - 2, x)); } // the face stays where it is, the legs run
      write(p, f, "-filter", "Lanczos", "-resize", `${w}x${h}!`, "-background", "none", "-gravity", "NorthWest", "-extent", `${CELL}x${CELL}-${x}-${run ? 4 : CELL - h - 4}`); cells.push(f);
    });
  }
  const rows = []; for (let i = 0; i < cells.length; i += 6) { const r = png(`chibi-row${i}`); magick(...cells.slice(i, i + 6), "-background", "none", "+append", r); rows.push(r); } magick(...rows, "-background", "none", "-append", png("chibi")); webp(png("chibi"), "chibi", 88);
  magick(...cells.slice(20, 28), "-background", "none", "+append", png("run")); execFileSync("cwebp", ["-quiet", "-m", "6", "-q", "82", png("run"), "-o", join(root, "assets/loading/season-run.webp")]);
}
// What may move in a background: red the sky, green the sea, blue the leaves. Made from the noon picture, so it fits all five.
if (doing("masks")) for (const place of ["street", "shop"]) {
  const p = read(join(art, `${place}-noon.png`)), m = { w: p.w, h: p.h, d: new Uint8ClampedArray(p.d.length) }, out = place === "street";
  for (let i = 0; i < p.w * p.h; i++) { const x = (i % p.w) / p.w, y = Math.floor(i / p.w) / p.h, r = p.d[i * 4], g = p.d[i * 4 + 1], b = p.d[i * 4 + 2], leaf = g > b + 26 && g > r - 12 && g > 60;
    const sky = !leaf && b > 120 && b >= r - 8 && (out ? x < 0.505 && y < 0.385 : x > 0.1 && x < 0.52 && y > 0.04 && y < 0.385), sea = !leaf && b > r + 38 && (out ? x < 0.44 && y > 0.4 && y < 0.62 : x > 0.1 && x < 0.52 && y > 0.4 && y < 0.6); m.d.set([sky ? 255 : 0, sea ? 255 : 0, leaf ? 255 : 0, 255], i * 4); }
  write(m, png("mask"), "-channel", "R", "-morphology", "Close", "Disk:10", "+channel", "-morphology", "Erode", "Disk:2", "-blur", "0x3", "-resize", "836x470!", "-channel", "R", "-fx", { shop: "u*min(1,max(0,(139-j)/16))", street: "u*min(1,max(0,(161-j)/18))" }[place], "+channel"); /* the hills and the lighthouse stand still, or there would be two of them */ webp(png("mask"), `${place}-mask`, 80);
}
if (doing("plates")) for (const place of ["street", "shop"]) for (const time of ["morning", "noon", "golden", "dusk", "night"]) { const f = join(art, `${place}-${time}.png`); if (existsSync(f)) webp(f, `${place}-${time}`, 82, "-sharp_yuv"); else console.warn("missing", f); }
// The permission picture shows a green card at the left and a red one at the right, but the left arrow denies and the right arrow allows: their colours change places.
if (doing("cgs")) {
  const p = read(join(from, "cg-permission.png")), d = p.d; for (let y = Math.floor(p.h * 0.6); y < p.h * 0.97; y++) for (let x = Math.floor(p.w * 0.52); x < p.w * 0.87; x++) {
    const i = (y * p.w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), left = x < p.w * 0.695; if (hi - lo < 18 || (!left && y > p.h * 0.86 && x > p.w * 0.775)) continue; const hue = ((hi === r ? (g - b) / (hi - lo) : hi === g ? 2 + (b - r) / (hi - lo) : 4 + (r - g) / (hi - lo)) * 60 + 360) % 360;
    if (left && hue > 120 && hue < 215) { d[i] = hi * 1.28; d[i + 1] = lo * 0.62; d[i + 2] = lo * 0.9 + (hi - lo) * 0.12; } else if (!left && (hue > 335 || hue < 13) && (hi - lo) / hi > 0.55) { d[i] = lo * 0.9; d[i + 1] = hi * 0.62; d[i + 2] = hi * 0.55; }
  }
  write(p, png("permission")); webp(png("permission"), "cg-permission", 84, "-sharp_yuv");
}
if (doing("cgs")) for (const n of ["morning", "jar", "rain", "dusk", "finale", "finale-1"]) { const f = join(from, `cg-${n}.png`); if (existsSync(f)) webp(f, `cg-${n}`, 82, "-sharp_yuv"); else console.warn("missing", f); }
console.log("all together", (readdirSync(to).filter((f) => f.endsWith(".webp")).reduce((n, f) => n + statSync(join(to, f)).size, 0) / 1048576).toFixed(2), "MB"); rmSync(tmp, { recursive: true });
