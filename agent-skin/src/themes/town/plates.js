// The small plates and the letters on them: panel, Context, clocks, Sessions, header row, tool calls and the tags of the subagents. Old brass, engraved long ago, still wiped now and then.
// The metal is worked out once for each plate (its small unevenness grows from its name, so it keeps it whatever is written on it) and the letters are cut into it when a text changes. Nothing here runs while a picture is made.
//   brass   warm even metal with a slightly darker rim and fine brushed grain, no stains. The letters are cut in and filled with black
//   red     Stop at work and every warning: the same metal under old red paint, thin along the rim, the letters cut through to the brass
//   lamp    a small field of enamel at the left end: whose train it is, or that something is on or asked
import { polyglot } from "../../engine/fonts.js";
import { C, clamp } from "./sheets.js";

/** A slab serif as on the plates of old engines. */
export const OLD = `"Town Plate", serif`;
const SIZE = 0.95, space = (heavy) => (heavy > 550 ? -0.009 : -0.019); // in sizes of the type
/** Sets the letters of a plate: always before measuring and before drawing. */
export const setting = (g, px, heavy = 700) => { g.font = `${heavy} ${px * SIZE}px ${OLD}`; g.letterSpacing = `${px * space(heavy)}px`; };
/** The dot and the colon of this face are narrow: a hair space gives them the room that an engraver leaves (5.6, 1.42, Effort: Medium). */
export const airy = (t) => String(t).replace(/(\d)\.(?=\d)/g, "$1\u200a.\u200a").replace(/(\S):/g, "$1\u200a:");
/** A lamp needs so much room at the left end, in sizes of the type. */
export const LAMP = 0.62;

const BRASS = [205, 167, 92], BROWN = [96, 62, 26], RED = [108, 19, 12];
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, N = 64, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** One soft field of chance from a name: at(x, y) is 0..1, about one hill in each square of size 1. */
const field = (seed) => {
  let s = [...seed].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 2166136261); const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, T = Float32Array.from({ length: N * N }, roll);
  return { roll, at(x, y) { const a = Math.floor(x), b = Math.floor(y); let f = x - a, e = y - b; f *= f * (3 - 2 * f); e *= e * (3 - 2 * e); const i = a & 63, j = (b & 63) * N, i1 = (a + 1) & 63, j1 = ((b + 1) & 63) * N; return (T[j + i] * (1 - f) + T[j + i1] * f) * (1 - e) + (T[j1 + i] * (1 - f) + T[j1 + i1] * f) * e; } };
};
/** The metal of one plate in pixels of the screen. u: how much of the picture one of them is. */
function metal(name, w, h, u, red, glow) {
  const F = field(name), c = sheet(w, h), g = c.getContext("2d"), p = g.createImageData(w, h), D = p.data, tall = h * u, off = F.roll() * 40, bevel = Math.max(1, Math.round(0.9 / u));
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
    const x = i * u, y = j * u, rim = Math.min(x, y, (w - i) * u, (h - j) * u), slow = F.at(x * 0.045 + off, y * 0.08), mid = F.at(x * 0.15, y * 0.19 + off), brush = F.at(x * 0.07 + 30, y * 1.9), dust = F.roll();
    const edge = Math.exp(-rim / (0.055 * tall + 0.7)), dirt = 0.4 * edge * (0.45 + 0.9 * mid) + 0.1 * step(0.5, 0.85, slow * 0.6 + mid * 0.4); // hands and cloths keep the middle clean
    let l = (1.05 - 0.15 * (0.62 * (i / w) + 0.38 * (j / h)) + (slow - 0.5) * 0.07 + (brush - 0.5) * 0.06 + (dust - 0.5) * 0.05) * (1 + 0.08 * glow), q = BRASS.map((v, n) => v + (BROWN[n] - v) * dirt);
    if (red) { const worn = 0.55 * step(0.45, 0.75, mid) * Math.exp(-rim / 0.9); l *= 1 + (slow - 0.5) * 0.12 - 0.12 * edge; q = q.map((v, n) => RED[n] + (v - RED[n]) * worn); } // the paint has gone thin along the rim
    if (i < bevel || j < bevel) l *= 1.22; else if (i >= w - bevel || j >= h - bevel) l *= 0.58; D[o] = q[0] * l; D[o + 1] = q[1] * l; D[o + 2] = q[2] * l; D[o + 3] = 255;
  }
  g.putImageData(p, 0, 0); return { c, F };
}
/** For the check of contrast: `cut` is told of every plate whose letters are cut, with the shape of the letters alone. */
export const watch = { cut: null };
const made = new Map(); let page = null, cut = null, bare = null;
/** The plate: its shadow on the panel, the metal, for `screws` two slotted ones. glow: 1 under the pointer. */
export function plate(g, name, x, y, w, h, { red = false, glow = 0, ring = null, lamp = null, unit = 1, screws = false } = {}) {
  const k = g.getTransform().a, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), key = `${W} ${H} ${k * unit} ${red} ${glow}`, e = clamp(h * 0.05, 1, 2.6);
  let own = made.get(name); if (own?.key !== key) { own = { key, ...metal(name, W, H, 1 / (k * unit), red, glow) }; made.set(name, own); }
  g.save(); g.fillStyle = "#2a1c08"; for (const [a, soft, i, j] of [[0.66, 2.2, 1.1, 1.5], [0.66, 0.5, 0.35, 0.5]]) { g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = e * soft * k; g.shadowOffsetX = e * i * k; g.shadowOffsetY = e * j * k; g.fillRect(x, y, w, h); } g.restore();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, Math.min(2, h * 0.06)); g.clip(); g.drawImage(own.c, x, y, w, h); g.restore();
  if (lamp) { const d = h * 0.17, a = x + d, b = y + d, m = h - 2 * d, t = m * 0.52, s = g.createLinearGradient(a, b, a + t, b + m); s.addColorStop(0, "rgba(255,255,255,.42)"); s.addColorStop(0.35, "rgba(255,255,255,.06)"); s.addColorStop(1, "rgba(0,0,0,.34)"); const f = Math.max(0.6, e * 0.42); g.fillStyle = "rgba(255,240,200,.7)"; g.fillRect(a, b, t + f, m + f); g.fillStyle = "#1d1206"; g.fillRect(a - f, b - f, t + f, m + f); g.fillStyle = lamp; g.fillRect(a, b, t, m); g.fillStyle = s; g.fillRect(a, b, t, m); } // let in like the letters
  if (ring) { g.strokeStyle = ring; g.lineWidth = Math.max(1.5, e); g.strokeRect(x - 1, y - 1, w + 2, h + 2); }
  if (screws) for (const [i, cx] of [x + h * 0.17, x + w - h * 0.17].entries()) {
    const r = h * 0.062, cy = y + h * 0.5, ball = (d, paint) => { g.fillStyle = paint; g.beginPath(); g.arc(cx, cy, d, 0, 7); g.fill(); }, dirt = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 2.4), s = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); dirt.addColorStop(0, "rgba(40,22,6,.75)"); dirt.addColorStop(1, "rgba(40,22,6,0)"); ball(r * 2.4, dirt); ball(r * 1.16, "#2c1b08");
    s.addColorStop(0, "#e9cf95"); s.addColorStop(0.5, "#a98443"); s.addColorStop(1, "#5e4119"); ball(r, s); g.save(); g.translate(cx, cy); g.rotate([0.7, -0.35][i] + own.F.at(3 + i, 7) - 0.5); g.fillStyle = "#1d1206"; g.fillRect(-r * 0.92, -r * 0.16, r * 1.84, r * 0.34); g.fillStyle = "rgba(255,236,190,.55)"; g.fillRect(-r * 0.85, r * 0.18, r * 1.7, Math.max(0.5, r * 0.09)); g.restore(); }
}

/** Letters cut into a plate. rows: [{ t, x, y, px, heavy }] or [{ draw(g), px }] for a small mark; x is the left end or, with `middle`, the middle. quiet: this control has nothing to do now. */
export function letter(g, W, H, rows, { red = false, middle = false, quiet = false } = {}) {
  const k = g.getTransform().a, w = Math.ceil(W * k), h = Math.ceil(H * k), { e: ox, f: oy } = g.getTransform(); cut ??= sheet(1, 1); page ??= sheet(1, 1); for (const c of [cut, page]) { c.width = w; c.height = h; } const m = (cut.pen ??= polyglot(cut.getContext("2d"))), l = page.getContext("2d");
  let px = 0; m.setTransform(k, 0, 0, k, 0, 0); m.textBaseline = "alphabetic"; m.fillStyle = "#000"; m.textAlign = middle ? "center" : "left"; for (const r of rows) { px = Math.max(px, r.px * k); if (r.draw) r.draw(m); else { setting(m, r.px, r.heavy); m.fillText(r.t, r.x + (middle ? (r.px * space(r.heavy ?? 700)) / 2 : 0), r.y); } }
  const d = clamp(px * 0.03, 0.5, 2.4), put = (dx, dy, alpha, soft = 0) => { g.save(); g.setTransform(1, 0, 0, 1, ox, oy); g.globalAlpha = alpha; if (soft) g.filter = `blur(${soft}px)`; g.drawImage(page, dx, dy); g.restore(); };
  const tint = (paint, dx = 0, dy = 0) => { l.globalCompositeOperation = "copy"; l.drawImage(cut, 0, 0); if (dx || dy) { l.globalCompositeOperation = "destination-out"; l.drawImage(cut, dx, dy); } l.globalCompositeOperation = "source-in"; l.fillStyle = paint; l.fillRect(0, 0, w, h); }; // with a shift only the wall that looks that way
  tint("#1c0f04"); put(d * 0.4, d * 0.5, red ? 0.4 : 0.15, d * 1.4); // a little of what gathered around the letters
  tint("#fff0c4"); put(d, d, red ? 0.26 : 0.8); tint("#1c0f04"); put(-d * 0.55, -d * 0.55, 0.42); // the lip: bright below, shaded above
  if (red) { bare ??= metal("letters", 256, 256, 0.5, false, 0).c; tint("#eccb82"); put(0, 0, 1); tint(l.createPattern(bare, "repeat")); put(0, 0, 0.2); tint("#241203", d, d); put(0, 0, px < 20 ? 0.3 : 0.6); tint("#fff3cf", -d * 0.8, -d * 0.8); put(0, 0, 0.45); }
  else { tint(quiet ? "#33230f" : "#1b1008"); put(0, 0, 1); tint("#000", d * 1.2, d * 1.2); put(0, 0, 0.75); tint("#8c6a34", -d * 0.8, -d * 0.8); put(0, 0, 0.42); } // black wax: the upper left wall lies in shade, the lower right one catches light
  watch.cut?.({ g, cut, at: [ox, oy], k, rows, red, middle, quiet });
}
