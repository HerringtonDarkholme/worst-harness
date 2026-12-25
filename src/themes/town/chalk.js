// The chalk of the board, all of it: its colours, its hand, and every line that is drawn and not written. The slate, its frame, the grain of the chalk and the dust are the stage's; what is made here
// is clean and sharp. A line is a little uneven, always in the same way: its form comes from what it belongs to, never from the clock or from where it stands, so nothing moves when the board does.
//   INK, PANEL, MARKS     colours for src/engine/text.js      HAND, CODE   the two faces, see fonts.css
//   stroke, frame, dab    one line, a frame by hand, a dot      pen, tagged, plate   what text.js and prose.js ask a theme to draw: marks beside the words, the name of a tool, the edge of a call
import { TEXT } from "../../engine/fonts.js";

/** Six sticks. On the slate each is at least 7 to 1. */
export const WHITE = "#f8f7f1", QUIET = "#cdd2cc", YELLOW = "#ffe594", GREEN = "#b6edb0", RED = "#ffbfb3", BLUE = "#addcff";
export const HAND = "'Town Chalk', 'National Park', sans-serif", CODE = TEXT;
export const INK = { you: YELLOW, say: WHITE, tool: QUIET, dim: QUIET, ask: YELLOW, option: WHITE, code: GREEN, warn: YELLOW, ok: GREEN, add: GREEN, bad: RED, cut: RED };

// ---- lines by hand
const seedOf = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }, noise = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** One stroke of chalk from a to b, w thick. ends: 1 a stroke with its own beginning and end; 0 it goes on in the next line of text, so it meets it exactly. */
export const stroke = (g, x0, y0, x1, y1, w, color, seed = "", { ends = 1, bow = 1 } = {}) => {
  const far = Math.hypot(x1 - x0, y1 - y0); if (far < 0.5) return; const r = noise(seedOf(seed)), nx = -(y1 - y0) / far, ny = (x1 - x0) / far, step = Math.max(w * 7, far / 240), n = Math.max(2, Math.ceil(far / step)), /* a line that still grows, under a heading being written, keeps the form it has */ sway = Math.min(w * 0.55, far * 0.012) * bow * (r() < 0.5 ? -1 : 1), up = [], down = [];
  for (let i = 0; i <= n; i++) { const t = n === 2 ? i / 2 : Math.min(1, (i * step) / far), off = Math.sin(t * Math.PI) * sway + (i && i < n ? (r() - 0.5) * w * 0.34 : 0), end = ends && (i === 0 || i === n) ? 0.62 : 1, half = (w / 2) * end * (i && i < n ? 0.86 + r() * 0.28 : 1), x = x0 + (x1 - x0) * t + nx * off, y = y0 + (y1 - y0) * t + ny * off; up.push([x + nx * half, y + ny * half]); down.unshift([x - nx * half, y - ny * half]); }
  g.fillStyle = color; g.beginPath(); [...up, ...down].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
};
/** A frame of four strokes that do not quite end where they met. */
export const frame = (g, x, y, w, h, thick, color, seed = "") => { const o = thick * 0.7; stroke(g, x - o, y, x + w + o * 0.4, y, thick, color, `${seed}t`); stroke(g, x + w, y - o * 0.5, x + w, y + h + o, thick, color, `${seed}r`); stroke(g, x + w + o, y + h, x - o * 0.5, y + h, thick, color, `${seed}b`); stroke(g, x, y + h + o * 0.4, x, y - o, thick, color, `${seed}l`); };
/** A dot, as a stick of chalk leaves it when it is pressed and turned once. */
export const dab = (g, x, y, r, color, seed = "") => { const q = noise(seedOf(`${seed}`)), n = 9, at = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = r * (0.88 + q() * 0.26); return [x + Math.cos(a) * k * 1.06, y + Math.sin(a) * k]; }); g.fillStyle = color; g.beginPath(); at.forEach(([px, py], i) => { const [nx, ny] = at[(i + 1) % n], mx = (px + nx) / 2, my = (py + ny) / 2; if (!i) { const [lx, ly] = at[n - 1]; g.moveTo((lx + px) / 2, (ly + py) / 2); } g.quadraticCurveTo(px, py, mx, my); }); g.fill(); };
/** The tick of a list. s: how large. */
export const tick = (g, x, y, s, w, color) => { stroke(g, x - s * 0.42, y + s * 0.02, x - s * 0.08, y + s * 0.38, w, color, "tick a"); stroke(g, x - s * 0.12, y + s * 0.4, x + s * 0.55, y - s * 0.46, w, color, "tick b"); };

// ---- what prose.js asks for: everything in a line of a reply that is not a letter. `after`: over the letters
const pen = (g, m, { at, top, low, lh, px, e, left, after }) => {
  const thin = Math.max(1.6, e * 0.062), firm = Math.max(2.2, e * 0.09), id = m.runs.map((x) => x.text).join("").slice(0, 60);
  if (after) { for (const x of m.runs) { if (x.under) stroke(g, x.x, at + e * 0.15, x.x + x.w, at + e * 0.15, thin, x.fill, x.text); if (x.strike) stroke(g, x.x - e * 0.06, at - e * 0.25, x.x + x.w + e * 0.06, at - e * 0.29, thin * 1.2, x.fill, x.text); } if (m.head && m.head < 3 && m.runs.length) stroke(g, left, at + e * 0.27, m.right + e * 0.5, at + e * 0.23, firm, YELLOW, "heading"); return; }
  for (let i = 0; i < (m.quote ?? 0); i++) { const x = left + i * e * 1.05 + e * 0.15; stroke(g, x, top, x, low, thin * 1.3, QUIET, "quote", { ends: 0, bow: 0 }); }
  if (m.code) { // a bracket at the left: open at the right, so a long line has all the room
    const x = m.code[0] + thin, head = m.edge === "top", foot = m.edge === "end", y0 = head ? top + lh * 0.5 : top, y1 = foot ? top + lh * 0.34 : low; stroke(g, x, y0, x, y1, thin * 1.25, GREEN, "code", { ends: 0, bow: 0 });
    if (head) stroke(g, x - thin * 0.5, y0, x + e * 0.95, y0, thin * 1.25, GREEN, "code top"); if (foot) stroke(g, x - thin * 0.5, y1, x + e * 0.95, y1, thin * 1.25, GREEN, "code end");
    if (m.label) { g.font = `400 ${px * 0.74}px ${HAND}`; g.fillStyle = QUIET; g.fillText(m.label, m.code[0] + e * 1.2, y0 + px * 0.24); } if (m.on) { const a = m.on[0]; stroke(g, a, at - px * 0.52, a, at - px * 0.2, thin, QUIET, "on a"); stroke(g, a, at - px * 0.2, a + px * 0.42, at - px * 0.2, thin, QUIET, "on b"); }
  }
  if (m.line) stroke(g, m.line[0], at - px * 0.3, m.line[1], at - px * 0.3, thin, QUIET, "rule"); if (m.over) stroke(g, m.over[0], top, m.over[1], top, thin * 0.8, QUIET, "over");
  if (m.rule) { const [a, b, strong, last] = m.rule; if (strong > 0.5) stroke(g, a - e * 0.1, low - firm, b + e * 0.2, low - firm, firm, YELLOW, id); else if (!last) { g.save(); g.globalAlpha *= 0.55; stroke(g, a, low - thin, b, low - thin, thin * 0.8, QUIET, id); g.restore(); } }
  if (m.mark && !m.mark.text) { const { x, box, dot } = m.mark, y = at - e * 0.27; if (box === undefined) { if (dot === 1) stroke(g, x - e * 0.16, y, x + e * 0.17, y - e * 0.02, firm, YELLOW, id); else dab(g, x, y, e * (dot === 2 ? 0.085 : 0.125), YELLOW, id); } else { const s = e * 0.58; frame(g, x - s * 0.35, y - s * 0.5, s, s, thin, QUIET, "box"); if (box) tick(g, x + s * 0.15, y - s * 0.04, s * 1.05, firm * 1.15, GREEN); } }
};
/* On a slate a dark ground cannot be seen: what is marked gets a line of yellow chalk below it. */ const wash = (g, { at, x0, x1, px, lh }) => stroke(g, x0, at + lh * 0.17, x1, at + lh * 0.17, Math.max(2.5, px * 0.13), YELLOW, `mark${Math.round(at)}`, { bow: 0.4 });
export const MARKS = { pen, wash, ground: "rgba(248,247,241,.07)", chip: "rgba(0,0,0,0)", head: YELLOW, strong: WHITE, link: BLUE, quote: QUIET, line: QUIET, key: YELLOW, str: WHITE, num: BLUE, rem: QUIET, bold: 800, lit: false }; // lit: the frame of chalk marks the answer (index.js), no ground of the engine lies behind it

// ---- what text.js asks for: the name of a tool, in a frame, and the edge of its lines in the colour of how it went
/** Returns where the text after it may begin. draw false: only that. */
export const tagged = (g, { name, skill, x, y, px, lh, draw }) => { g.font = `800 ${px * 0.72}px ${HAND}`; const wide = g.measureText(name).width + px * 0.66, ink = skill ? BLUE : YELLOW; if (draw) { frame(g, x + px * 0.05, y - lh * 0.55, wide - px * 0.1, lh * 0.68, Math.max(1.5, px * 0.055), ink, name); g.fillStyle = ink; g.fillText(name, x + px * 0.33, y - px * 0.03); } return x + wide + px * 0.4; };
const plate = (g, { x, top, lh, px, edge, first, last }) => stroke(g, x + px * 0.1, top + (first ? lh * 0.12 : 0), x + px * 0.1, top + lh * (last ? 0.88 : 1), Math.max(2, px * 0.09), edge, "call", { ends: 0, bow: 0 });
export const PANEL = { draw: plate, tagged, fill: "rgba(0,0,0,0)", bare: true, tag: YELLOW, name: YELLOW, text: WHITE, note: QUIET, run: YELLOW, ok: GREEN, bad: RED, ask: YELLOW, off: QUIET, skill: [BLUE, BLUE] };
