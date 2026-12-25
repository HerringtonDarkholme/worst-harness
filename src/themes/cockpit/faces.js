import { fitted } from "../../engine/fit.js";
import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";
import { short } from "../../engine/names.js";

// Everything drawn on the car's glass displays. Each face is a canvas with a `view` (what to show, as plain
// values) and a `draw`. It is redrawn only when its view changes, so an idle dash costs nothing.
const INK = "#f6eee2", SOFT = "#b3a898", FAINT = "#40392f", ACCENT = "#ff9a4d", GOOD = "#8fe0a0", BAD = "#ff5a45";
const font = (px, w = 600) => `${w} ${px}px ${LABEL}`, clamp = (x) => Math.min(1, Math.max(0, x));
const text = (g, s, x, y, px, color = INK, align = "left", w = 600, max) => { g.font = font(px, w); g.fillStyle = color; g.textAlign = align; g.letterSpacing = "0.3px"; /* any spacing stops "--" from joining into one dash */ const t = max ? fitted(g, s, max) : String(s); g.fillText(t, x, y); return g.measureText(t).width; };
const bar = (g, x, y, w, h, v, color, known = true) => { g.fillStyle = FAINT; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (!known) return; g.fillStyle = color; g.beginPath(); g.roundRect(x, y, Math.max(h, w * clamp(v)), h, h / 2); g.fill(); };
const at = (ms) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), day = (ms) => new Date(ms).toLocaleDateString([], { weekday: "short" });
const pct = (v, known) => (known ? `${Math.round(v * 100)}%` : "--");

const FACES = {
  // context left, tokens per second, cost, and the two usage limits
  driver: {
    size: [1700, 510],
    view: (s, x) => ({ rate: Math.round(x.rate), status: x.status, busy: x.busy, fresh: Math.round((x.refill ?? 0) * 12), scan: s.thinking ? Math.floor(x.now * 20) % 72 : -1, health: Math.round(s.health * 100), mana: Math.round(s.mana * 100), week: Math.round((s.week ?? 0) * 100), kh: s.known.health, km: s.known.mana, kw: s.known.week, cost: s.session.cost?.toFixed(2), reset: s.manaReset, wreset: s.weekReset, warn: x.warn }),
    draw(g, w, h, v) {
      // the rev band: a shallow arc of ticks over the number
      const cx = w / 2, R = w * 0.42, cy = h * 0.12 + R, n = 72, spread = 0.62;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), a = -Math.PI / 2 + (t - 0.5) * spread * 2, big = i % 9 === 0 || i === n - 1, scan = v.scan >= 0 ? Math.max(0, 1 - Math.abs((v.scan < 36 ? v.scan : 71 - v.scan) * 2 - i) / 9) : 0, on = t <= v.rate / 200 && v.rate > 0; g.strokeStyle = on ? (t > 0.8 ? BAD : ACCENT) : scan > 0 ? `rgba(255,154,77,${0.2 + scan * 0.8})` : FAINT; g.lineWidth = big ? 9 : 6; g.lineCap = "round"; const r0 = R - (big ? 40 : 28); g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.stroke(); }
      text(g, v.rate, cx, h * 0.6, h * 0.42, INK, "center"); text(g, "tokens / s", cx, h * 0.72, h * 0.1, SOFT, "center", 500);
      text(g, v.warn ? "Check the last step" : v.status, cx, h * 0.915, h * 0.125, v.warn ? BAD : v.busy ? ACCENT : INK, "center");
      const L = w * 0.045, W = w * 0.2, low = v.kh && v.health < 20;
      text(g, "Context left", L, h * 0.38, h * 0.105, SOFT, "left", 500); text(g, pct(v.health / 100, v.kh), L, h * 0.63, h * 0.25, low ? BAD : INK); bar(g, L, h * 0.7, W, h * 0.03, v.health / 100, low ? BAD : ACCENT, v.kh); if (v.fresh) { g.globalAlpha = v.fresh / 12; bar(g, L, h * 0.695, W * (1.3 - v.fresh / 40), h * 0.042, 1, "#fff1d6"); g.globalAlpha = 1; } /* it has just been refilled */
      text(g, v.cost === undefined ? "$ --" : `$${v.cost}`, L, h * 0.915, h * 0.125, INK);
      const X = w * 0.955 - W, row = (label, value, known, reset, y) => { const lowU = known && value < 15; text(g, label, X, y, h * 0.105, SOFT, "left", 500); text(g, pct(value / 100, known), X + W, y, h * 0.15, lowU ? BAD : INK, "right"); bar(g, X, y + h * 0.045, W, h * 0.03, value / 100, lowU ? BAD : ACCENT, known); if (reset) text(g, `resets ${reset}`, X, y + h * 0.175, h * 0.095, SOFT, "left", 500); };
      row("5 hours", v.mana, v.km, v.reset && at(v.reset), h * 0.4); row("7 days", v.week, v.kw, v.wreset && day(v.wreset), h * 0.74);
    },
  },
  mode: { size: [560, 400], view: (s, x) => ({ now: s.loadout.mode, list: x.offer.modes, ...inHand(x.held.mode, x.offer.modes), over: x.hover === "mode", tall: x.tall, skill: s.skills.at(-1) }), draw: (g, w, h, v) => selector(g, w, h, "Mode", v) },
  // Over the model stands the effort, which is what the knob beside it sets: the knob itself is too small for a word.
  model: { size: [560, 400], view: (s, x) => ({ now: short(s.loadout.model), list: x.offer.models, ...inHand(x.held.model, x.offer.models), over: x.hover === "model", turned: !!x.held.effort || x.hover === "effort", tall: x.tall, effort: x.held.effort ? x.offer.efforts[x.held.effort.notch] : s.loadout.effort }), draw: (g, w, h, v) => selector(g, w, h, v.effort ? `${v.effort} effort` : "Model", v) },
  knob: {
    size: [400, 400],
    view: (s, x) => ({ now: s.loadout.effort, list: x.offer.efforts, ...inHand(x.held.effort, x.offer.efforts, false), over: !!x.held.effort || x.hover === "effort" }),
    draw(g, w, h, v) { const n = v.list.length, k = v.list.indexOf(v.now); for (let i = 0; i < n; i++) { const span = (Math.PI * 1.5) / n, a = Math.PI * 0.75 + i * span; g.strokeStyle = i <= k ? (v.over ? INK : ACCENT) : FAINT; g.lineWidth = 46; g.lineCap = "butt"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.36, a + 0.08, a + span - 0.08); g.stroke(); } },
  },
};
// While a hand is on a control its face shows what is under the hand. pos: where between the notches, for a name that slides.
const inHand = (held, list, slides = true) => held && { now: list[held.notch], ...(slides && { pos: Math.round(held.pos * 50) / 50 }) };
// The middle of the first and of the last of the n marks under a name, 0..1 across the pane.
export const segments = (n) => { const W = (0.85 - 0.02 * (n - 1)) / n; return [0.075 + W / 2, 0.925 - W / 2]; };
function selector(g, w, h, label, v) {
  const px = h / Math.max(20, v.tall ?? 52), cap = Math.min(h * 0.32, Math.max(h * 0.19, 12 * px)), two = 12 * px <= h * 0.32; // one pixel on the screen, and the small line over the name: never under 12 of them; on a very small pane the name stands alone
  const size = two ? h * 0.36 : h * 0.44, base = two ? h * 0.7 : h * 0.6, L = w * 0.075, W0 = w * 0.85;
  if (v.skill) { g.fillStyle = ACCENT; g.beginPath(); g.roundRect(L, h * 0.06, W0, cap * 1.25, h * 0.05); g.fill(); text(g, v.skill, w * 0.5, h * 0.06 + cap * 0.98, cap, "#160b04", "center", 600, W0 * 0.92); } else if (two) { g.font = font(cap, 500); if (g.measureText(label).width > W0) label = label.replace(/ effort$/, ""); text(g, label, L, h * 0.06 + cap * 0.95, cap, v.over || v.turned ? ACCENT : "#cfc5b6", "left", 500, W0); }
  g.font = font(size); const wide = g.measureText(v.now).width, off = v.pos === undefined ? 0 : v.pos - v.list.indexOf(v.now); if (two || !v.skill) { g.globalAlpha = 1 - Math.abs(off) * 1.5; text(g, v.now, L + off * w * 0.16, base, size * Math.min(1, W0 / wide), v.pos === undefined ? INK : ACCENT); g.globalAlpha = 1; }
  const n = v.list.length, gap = w * 0.02, W = (W0 - gap * (n - 1)) / n; v.list.forEach((m, i) => { g.fillStyle = m === v.now && v.pos === undefined ? ACCENT : FAINT; g.beginPath(); g.roundRect(L + i * (W + gap), h * 0.82, W, h * 0.055, h * 0.02); g.fill(); }); if (v.pos !== undefined) { g.fillStyle = ACCENT; g.beginPath(); g.roundRect(L + v.pos * (W + gap), h * 0.8, W, h * 0.09, h * 0.03); g.fill(); }
}

// aspects: { driver: 3.3, ... } from the model; a face keeps its height in pixels and takes the model's shape.
export function createFaces(aspects = {}) {
  const faces = {};
  for (const [name, f] of Object.entries(FACES)) { const canvas = document.createElement("canvas"); canvas.height = f.size[1]; canvas.width = Math.round(aspects[name] ? f.size[1] * aspects[name] : f.size[0]); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; faces[name] = { canvas, map, g: canvas.getContext("2d"), key: "", f }; }
  return {
    faces,
    update(state, extra) { for (const o of Object.values(faces)) { const v = o.f.view(state, extra), key = JSON.stringify(v); if (key === o.key) continue; o.key = key; const { width: w, height: h } = o.canvas; o.g.fillStyle = "#030303"; o.g.fillRect(0, 0, w, h); o.g.textBaseline = "alphabetic"; o.f.draw(o.g, w, h, v); o.map.needsUpdate = true; } },
  };
}
