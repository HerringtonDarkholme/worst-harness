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
  // the route (tasks), then what runs in the background and what waits in the queue
  centre: {
    size: [2000, 400],
    view: (s, x) => ({ tasks: s.tasks.map((t) => [t.text, t.done]), shells: [...s.spells.values()].map((e) => e.name), crew: [...s.minions.values()].map((m) => m.name), queue: s.queue, place: s.session.folder, branch: s.session.branch, quest: s.quest?.title, pulse: s.spells.size ? Math.floor(x.now * 3) % 3 : 0 }),
    draw(g, w, h, v) {
      const x0 = w * 0.035, mid = w * 0.53, done = v.tasks.filter((t) => t[1]).length, n = v.tasks.length;
      if (n) {
        const now = v.tasks[Math.min(done, n - 1)][0], y = h * 0.69, x1 = mid - w * 0.05, X = (i) => (n === 1 ? x0 + 16 : x0 + 16 + (i / (n - 1)) * (x1 - x0 - 32));
        text(g, done === n ? "Route complete" : now, x0, h * 0.42, h * 0.26, done === n ? GOOD : INK, "left", 600, x1 - x0 - w * 0.1); text(g, `${done} of ${n}`, x1, h * 0.42, h * 0.17, SOFT, "right", 500);
        g.lineCap = "round"; g.lineWidth = 10; g.strokeStyle = FAINT; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(n - 1), y); g.stroke(); if (done) { g.strokeStyle = GOOD; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(Math.min(done, n - 1)), y); g.stroke(); }
        v.tasks.forEach(([, ok], i) => { g.fillStyle = ok ? GOOD : i === done ? ACCENT : "#0a0806"; g.strokeStyle = ok ? GOOD : i === done ? ACCENT : SOFT; g.lineWidth = 6; g.beginPath(); g.arc(X(i), y, i === done ? 21 : 15, 0, 7); g.fill(); g.stroke(); });
        text(g, done < n - 1 ? `Then ${v.tasks[done + 1][0]}` : "", x0, h * 0.94, h * 0.175, SOFT, "left", 500, x1 - x0);
      } else { text(g, v.quest ?? "No tasks yet", x0, h * 0.42, h * 0.26, v.quest ? INK : SOFT, "left", 600, mid - x0 - w * 0.05); if (v.place || v.branch) text(g, [v.place, v.branch && `on ${v.branch}`].filter(Boolean).join(" "), x0, h * 0.68, h * 0.16, SOFT, "left", 500, mid - x0 - w * 0.05); }
      g.strokeStyle = FAINT; g.lineWidth = 3; g.beginPath(); g.moveTo(mid, h * 0.18); g.lineTo(mid, h * 0.86); g.stroke();
      const X = mid + w * 0.035, W = w * 0.965 - X, line = (label, value, y, live) => { text(g, label, X, y, h * 0.175, SOFT, "left", 500); text(g, value, X + w * 0.104, y, h * 0.185, live ? INK : SOFT, "left", live ? 600 : 500, W - w * 0.104); };
      line("Shell", v.shells.length ? v.shells.at(-1) + (v.shells.length > 1 ? ` and ${v.shells.length - 1} more` : "") : "None running", h * 0.35, v.shells.length); if (v.crew.length) { const y = h * 0.6, x = X + w * 0.104, n = text(g, v.crew.length, x, y + h * 0.025, h * 0.29, ACCENT); text(g, "Agents", X, y, h * 0.175, INK, "left", 600); text(g, [...new Set(v.crew)].join(", "), x + n + w * 0.014, y, h * 0.185, INK, "left", 600, W - w * 0.118 - n); } else line("Agents", "None out", h * 0.6); line("Next", v.queue.length ? v.queue[0] : "Nothing queued", h * 0.85, v.queue.length);
      if (v.shells.length) for (let i = 0; i < 3; i++) { g.fillStyle = i === v.pulse ? ACCENT : FAINT; g.beginPath(); g.arc(X + W - 60 + i * 26, h * 0.13, 8, 0, 7); g.fill(); }
    },
  },
  touch: {
    size: [2000, 160],
    view: (s, x) => ({ hover: x.hover, press: x.press, fast: s.loadout.haste }),
    draw(g, w, h, v, zones) { zones.forEach(([name, x0, x1]) => { const on = v.press === name || (name === "fast" && v.fast), over = v.hover === name, X = (x0 + x1) / 2 * w; if (on || over) { const l = g.createLinearGradient(0, h, 0, 0); l.addColorStop(0, on ? "rgba(255,154,77,.55)" : "rgba(246,238,226,.16)"); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.fillRect(x0 * w, 0, (x1 - x0) * w, h); } text(g, name[0].toUpperCase() + name.slice(1), X, h * 0.62, h * 0.44, on ? ACCENT : over ? INK : "#d8cdbd", "center"); if (on) { g.fillStyle = ACCENT; g.fillRect(X - 46, h * 0.84, 92, 6); } }); },
  },
  mode: { size: [560, 400], view: (s, x) => ({ now: s.loadout.mode, list: x.offer.modes, ...inHand(x.held.mode, x.offer.modes), over: x.hover === "mode", skill: s.skills.at(-1) }), draw: (g, w, h, v) => selector(g, w, h, "Mode", v) },
  model: { size: [560, 400], view: (s, x) => ({ now: short(s.loadout.model), list: x.offer.models, ...inHand(x.held.model, x.offer.models), over: x.hover === "model" }), draw: (g, w, h, v) => selector(g, w, h, "Model", v) },
  knob: {
    size: [400, 400],
    view: (s, x) => ({ now: s.loadout.effort, list: x.offer.efforts, ...inHand(x.held.effort, x.offer.efforts, false), over: !!x.held.effort || x.hover === "effort" }),
    draw(g, w, h, v) { const n = v.list.length, k = v.list.indexOf(v.now); for (let i = 0; i < n; i++) { const span = (Math.PI * 1.5) / n, a = Math.PI * 0.75 + i * span; g.strokeStyle = i <= k ? ACCENT : FAINT; g.lineWidth = 20; g.lineCap = "butt"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, a + 0.05, a + span - 0.05); g.stroke(); } text(g, v.now, w / 2, h * 0.6, v.now.length > 5 ? h * 0.195 : h * 0.36, v.over ? ACCENT : INK, "center"); },
  },
};
// While a hand is on a control its face shows what is under the hand. pos: where between the notches, for a name that slides.
const inHand = (held, list, slides = true) => held && { now: list[held.notch], ...(slides && { pos: Math.round(held.pos * 50) / 50 }) };
// The middle of the first and of the last of the n marks under a name, 0..1 across the pane.
export const segments = (n) => { const W = (0.82 - 0.02 * (n - 1)) / n; return [0.09 + W / 2, 0.91 - W / 2]; };
function selector(g, w, h, label, v) {
  if (v.skill) { g.fillStyle = ACCENT; g.beginPath(); g.roundRect(w * 0.09, h * 0.115, w * 0.82, h * 0.225, h * 0.05); g.fill(); text(g, v.skill, w * 0.5, h * 0.285, h * 0.18, "#160b04", "center", 600, w * 0.76); } else text(g, label, w * 0.09, h * 0.29, h * 0.19, v.over ? ACCENT : SOFT, "left", 500); g.font = font(h * 0.34); const wide = g.measureText(v.now).width, off = v.pos === undefined ? 0 : v.pos - v.list.indexOf(v.now); g.globalAlpha = 1 - Math.abs(off) * 1.5; text(g, v.now, w * (0.09 + off * 0.16), h * 0.66, h * 0.34 * Math.min(1, (w * 0.84) / wide), v.pos === undefined ? INK : ACCENT); g.globalAlpha = 1;
  const n = v.list.length, gap = w * 0.02, W = (w * 0.82 - gap * (n - 1)) / n; v.list.forEach((m, i) => { g.fillStyle = m === v.now && v.pos === undefined ? ACCENT : FAINT; g.beginPath(); g.roundRect(w * 0.09 + i * (W + gap), h * 0.79, W, h * 0.045, h * 0.02); g.fill(); }); if (v.pos !== undefined) { g.fillStyle = ACCENT; g.beginPath(); g.roundRect(w * 0.09 + v.pos * (W + gap), h * 0.775, W, h * 0.075, h * 0.03); g.fill(); }
}

// aspects: { driver: 3.3, ... } from the model; a face keeps its height in pixels and takes the model's shape.
// zones: [[name, u0, u1], ...] for the touch strip. The last one says how to get help, and is as wide as its words.
export const STRIP = [...["compact", "rewind", "diff", "plan", "tasks", "usage", "fast"].map((n, i) => [n, i * 0.119, (i + 1) * 0.119]), ["? for help", 0.833, 1]];
export function createFaces(aspects = {}, zones = STRIP) {
  const faces = {};
  for (const [name, f] of Object.entries(FACES)) { const canvas = document.createElement("canvas"); canvas.height = f.size[1]; canvas.width = Math.round(aspects[name] ? f.size[1] * aspects[name] : f.size[0]); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; faces[name] = { canvas, map, g: canvas.getContext("2d"), key: "", f }; }
  return {
    faces,
    update(state, extra) { for (const o of Object.values(faces)) { const v = o.f.view(state, extra), key = JSON.stringify(v); if (key === o.key) continue; o.key = key; const { width: w, height: h } = o.canvas; o.g.fillStyle = "#030303"; o.g.fillRect(0, 0, w, h); o.g.textBaseline = "alphabetic"; o.f.draw(o.g, w, h, v, zones); o.map.needsUpdate = true; } },
  };
}
