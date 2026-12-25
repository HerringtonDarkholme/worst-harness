// What a thing says of itself: a scrap torn from the baking paper, written by hand and laid beside it. Light comes from the lamp at the upper left, so it is brighter there and its shadow falls to the lower right.
//   spotFor   where it lies: never over the words of its own thing, over other plates only when there is no other place, always whole in the window
//   scrap     the paper; the same thing always has the same tear     fold   it comes and goes as softly as the light
import { INKED, clamp } from "./words.js";
import { FACES } from "./letters.js";
import { COMES, GOES } from "./near.js";

export const HAND = FACES.tag[1], SOFT = "#493225", ROUND = 10, GAP = 6; // SOFT: the last line, what a click does; ROUND: room for the shadow on every side
const common = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
export const seedOf = (name) => { let h = 7; for (const c of String(name)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };

/** thing: its box; own: the box of its words; plates: those of all others; paper: where the conversation stands; [W, H] the window, [w, h] the scrap. All in window pixels. */
export const spotFor = ({ thing: t, own, plates = [], paper, window: [W, H], size: [w, h] }) => {
  const mid = (t[0] + t[2]) / 2 - w / 2, high = (t[1] + t[3]) / 2 - h / 2, up = t[1] - h - GAP, low = t[3] + GAP, tries = [[mid, up], [mid, low], [t[0], up], [t[2] - w, up], [t[0], low], [t[2] - w, low], [t[2] + GAP, high], [t[0] - w - GAP, high]]; let best = null, least = Infinity;
  for (const [i, [a, b]] of tries.entries()) { const x = clamp(a, GAP, Math.max(GAP, W - w - GAP)), y = clamp(b, GAP, Math.max(GAP, H - h - GAP)), box = [x, y, x + w, y + h], cost = (own ? common(box, own) * 1000 : 0) + common(box, t) * 100 + plates.reduce((n, p) => n + common(box, p), 0) * 10 + (paper ? common(box, paper) * 0.5 : 0) + i * w * h * 0.12; if (cost < least) { least = cost; best = [x, y]; } }
  return best;
};

/** The paper of the scrap, w by h, from x, y. The upper edge and the left one were cut, the other two are torn. */
export const scrap = (g, x, y, w, h, seed = 1) => {
  let n = seed >>> 0; const r = () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 5; i++) r(); const pts = [], bias = (r() - 0.5) * 2.4;
  const edge = (x0, y0, x1, y1, torn) => { const len = Math.hypot(x1 - x0, y1 - y0), k = torn ? Math.max(2, Math.round(len / 3.2)) : 1, nx = (y1 - y0) / len, ny = -(x1 - x0) / len; let d = 0; for (let i = 0; i < k; i++) { d = torn ? d * 0.6 + (r() - 0.5) * 2.8 : 0; const t = i / k; pts.push([x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d]); } };
  edge(x, y, x + w, y + bias * 0.3, false); edge(x + w, y + bias * 0.3, x + w - 1, y + h, true); edge(x + w - 1, y + h, x, y + h + bias * 0.4, true); edge(x, y + h, x, y, false);
  const path = () => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); };
  g.save(); g.shadowColor = "rgba(12,5,0,.55)"; g.shadowBlur = 9; g.shadowOffsetX = 3; g.shadowOffsetY = 4; path(); g.fillStyle = "#ecd2a6"; g.fill(); g.restore();
  g.save(); path(); g.clip(); const c = g.createLinearGradient(x, y, x + w, y + h); c.addColorStop(0, "rgba(255,246,222,.52)"); c.addColorStop(0.55, "rgba(255,240,210,.06)"); c.addColorStop(1, "rgba(120,66,22,.15)"); g.fillStyle = c; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.lineWidth = 0.5; for (let i = 0; i < Math.min(500, (w * h) / 90); i++) { const a = r() * 7, u = x + r() * w, v = y + r() * h; g.strokeStyle = r() < 0.5 ? "rgba(255,250,230,.32)" : "rgba(120,74,34,.14)"; g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a) * 5, v + Math.sin(a) * 3); g.stroke(); }
  g.lineWidth = 1.6; g.strokeStyle = "rgba(255,249,232,.5)"; g.beginPath(); pts.slice(1).forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); g.restore(); // where it is torn the fibres are bare and lighter
};

/** One scrap in time: it goes before another one comes. want: what is to be said now, or null; what() draws it anew. */
export const createFold = (still) => {
  let on = 0, key = null;
  return { get on() { return on; }, get key() { return key; }, update(want, dt) { const change = want !== null && want !== key && on === 0; if (change) key = want; on = clamp(on + (want !== null && want === key ? dt / COMES : -dt / GOES)); if (still) on = want !== null && want === key ? 1 : 0; return { change, alpha: on * on * (3 - 2 * on) }; } };
};
export const colorOf = (last) => (last ? SOFT : INKED);
