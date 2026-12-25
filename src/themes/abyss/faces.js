import { fitted } from "../../engine/fit.js";
import { titled } from "../../engine/names.js";
import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";
export { short } from "../../engine/names.js";

// The one display on the bridge: the dive. `view` picks plain values, `draw` runs only when they change.
const INK = "#e6f1ef", SOFT = "#7d9795", FAINT = "#1a2527", LIT = "#9fe6dc", AMBER = "#f2b87a", BAD = "#ff6a5c", GOOD = "#94dba4";
const TINY = 0.112, SMALL = 0.126, PAD = 0.05;
/** Sets the largest size up to `px` at which `s` is no wider than `max`, but not under `least`. Returns it. */
export const fit = (g, s, weight, px, max, least = px * 0.72) => { const at = (n) => { g.font = `${weight} ${n}px ${LABEL}`; g.letterSpacing = `${n * 0.02}px`; return g.measureText(String(s)).width; }; const wide = at(px); if (max && wide > max) { px = Math.max(least, px * (max / wide)); at(px); } return px; };
/** Text on a display; it gets smaller before it is cut. */
export const text = (g, s, x, y, px, color, align = "left", max, least) => { fit(g, s, 500, px, max, least); g.fillStyle = color; g.textAlign = align; const t = max ? fitted(g, s, max + 1) : String(s); g.fillText(t, x, y); return g.measureText(t).width; };
const FACES = {
  // the dive: the step in hand on its track, then who is out, what runs, what waits
  dive: {
    view: (s, x) => ({ tasks: s.tasks.map((t) => [t.text, t.done]), shells: [...s.spells.values()].map((e) => e.name), crew: [...s.minions].map(([id, m]) => titled(s.stories.get(id)) || m.name), queue: s.queue, quest: s.quest?.title, place: s.session.branch ?? s.session.folder, pr: s.session.pr ? `PR #${s.session.pr.number} ${s.session.pr.state}` : "", status: x.status, warn: x.warn, module: x.module }),
    draw(g, w, h, v) {
      if (v.module) { v = { ...v, warn: false, status: "Module", tasks: [], quest: v.module }; }
      const p = h * PAD, W = w - 2 * p, n = v.tasks.length, done = v.tasks.filter((t) => t[1]).length, all = n && done === n; text(g, v.warn ? "Check the last step" : v.status, p, h * 0.13, h * TINY, v.warn ? BAD : LIT); if (n) text(g, `${Math.min(done + 1, n)} of ${n}`, w - p, h * 0.13, h * TINY, SOFT, "right"); text(g, n ? (all ? "Dive complete" : v.tasks[done][0]) : v.quest ?? "No task yet", p, h * 0.32, h * 0.165, all ? GOOD : n || v.quest ? INK : SOFT, "left", W);
      const y = h * 0.44; g.fillStyle = FAINT; g.fillRect(p, y - 1, W, 2); for (let i = 0; i < n; i++) { const x = p + 7 + (n > 1 ? i / (n - 1) : 0) * (W - 14), r = i === done ? 9 : 6; g.fillStyle = i < done ? GOOD : i === done ? LIT : "#40565a"; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); if (i < done) g.fillRect(x, y - 1, (W - 14) / Math.max(1, n - 1), 2); }
      const row = (i, a, b, c) => { const y = h * (0.625 + i * 0.16); text(g, a, p, y, h * TINY, SOFT); text(g, b, p + W * 0.24, y, h * SMALL, c, "left", W * 0.76); }; row(0, "Drones", v.crew.length ? `${v.crew.length} working: ${v.crew.join(", ")}` : "None out", v.crew.length ? AMBER : SOFT); row(1, "Beacon", v.shells.length > 1 ? `${v.shells.length} running` : v.shells[0] ?? "None", v.shells.length ? AMBER : SOFT); row(2, "Next", v.queue[0] ?? ([v.place && `On ${v.place}`, v.pr].filter(Boolean).join(", ") || "Nothing"), v.queue.length ? INK : SOFT);
    },
  },
};

/** What a press on the dive's screen means, by its height in the picture (0 at the top). */
export const diveAt = (y, s) => {
  if (y < 0.52) return { name: "tasks", hint: s.tasks.length ? `Tasks: ${s.tasks.filter((t) => t.done).length} of ${s.tasks.length} done` : "No task yet" }; if (y < 0.68) return s.stories.size ? { name: "agents", hint: `Subagents: ${s.minions.size ? `${s.minions.size} working. ` : ""}Open or stop one` } : { name: null, hint: "No subagent is out" };
  if (y < 0.84) return s.spells.size ? { name: "shells", hint: "Background commands: the last output, or stop one" } : { name: null, hint: "Nothing runs in the background" }; const last = s.queue.at(-1), { pr } = s.session;
  return last !== undefined ? { name: "unqueue", payload: { text: last }, hint: "Queued. Click to take the last one back" } : pr ? { name: pr.url ? "follow" : null, payload: { url: pr.url }, hint: `Pull request #${pr.number}, ${pr.state}` } : { name: null, hint: s.session.folder ? `Folder ${s.session.folder}` : "Nothing waits" };
};

export function createFaces(aspects, height = 560) {
  const faces = {}; for (const [name, f] of Object.entries(FACES)) { const canvas = document.createElement("canvas"); canvas.height = height; canvas.width = Math.round(height * aspects[name]); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; faces[name] = { canvas, map, g: canvas.getContext("2d"), key: "", f }; }
  return { faces, update(state, extra) { for (const o of Object.values(faces)) { const v = o.f.view(state, extra), key = JSON.stringify(v); if (key === o.key) continue; o.key = key; const { width: w, height: h } = o.canvas; o.g.fillStyle = "#000"; o.g.fillRect(0, 0, w, h); o.g.textBaseline = "alphabetic"; o.f.draw(o.g, w, h, v); o.map.needsUpdate = true; } }, dispose() { for (const o of Object.values(faces)) o.map.dispose(); } };
}
