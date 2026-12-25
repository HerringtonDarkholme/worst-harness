// The goal, on its plate on the roof of the cabinet: what has to be true, a small cube for each check, and what the last check found. It stays until the next message after it is reached.
//   aim.set(e) check(e) end(e)   the events      next() gone() found(goal)   a message was sent, all is new, there was a goal before the theme came
//   lamp(show)   the light in the glass: false (no plate), "wait", "met", "off"      key(show, still, lit), paint(g, w, h)   the words, and the light that runs through the plate with the light of the well (goal.js)
import { clamp, cutTo, ease, INK, one, put, rule, wide } from "./words.js";
const MOST = 6, AMBER = "#e0a24a", GREEN = "#4fd08a", DIM = "#53626b", plural = (n) => `${n} ${n === 1 ? "check" : "checks"}`;
/** A small cube of glass: a check. The one that held carries a tick */
const cube = (g, x, y, s, c, held, was, flash) => { if (flash > 0) { const q = g.createRadialGradient(x + s / 2, y + s / 2, s * 0.3, x + s / 2, y + s / 2, s * 1.5); q.addColorStop(0, `rgba(${held ? "190,255,220" : "255,214,150"},${0.7 * flash})`); q.addColorStop(1, "rgba(120,255,180,0)"); g.fillStyle = q; g.fillRect(x - s, y - s, s * 3, s * 3); } g.beginPath(); g.roundRect(x, y, s, s, s * 0.18); g.globalAlpha = held ? 0.95 : was ? 0.42 : 0.16; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.lineWidth = 0.022; g.strokeStyle = held ? "#c9ffe0" : c; g.stroke(); g.fillStyle = `rgba(255,255,255,${held ? 0.75 : 0.35})`; g.fillRect(x + s * 0.2, y + s * 0.12, s * 0.45, 0.018); if (!held) return; g.beginPath(); g.moveTo(x + s * 0.24, y + s * 0.54); g.lineTo(x + s * 0.43, y + s * 0.73); g.lineTo(x + s * 0.78, y + s * 0.32); g.lineWidth = s * 0.15; g.strokeStyle = "#06331c"; g.stroke(); };
/** Shortened after a whole word */
export const brief = (t, short) => { if (!short.endsWith("…")) return short; const s = short.slice(0, -1), at = /^\s|^$/.test(t.slice(s.length)) ? s.length : s.lastIndexOf(" "); return at > short.length * 0.4 ? `${s.slice(0, at).replace(/[\s,.:;]+$/, "")}…` : short; };
const fit = (g, t, z, most, w = 600) => brief(t, cutTo(g, t, z, (most - 0.02 * z * t.length * 0.5) / 0.86, w));
export const createAim = () => {
  let a = null, now = 0, beat = -9, m = { run: 0, flash: 0, wake: 0, lit: false };
  /** What stands in the second line */ const under = () => (a.over === "met" ? (a.checks > 1 ? `Reached after ${plural(a.checks)}` : "Reached") : a.over === "off" ? `Given up${a.note ? `: ${a.note}` : ""}` : a.checks ? `Not yet${a.note ? `: ${a.note}` : ""}` : "Not checked yet");
  const api = {
    get on() { return !!a; }, get text() { return a?.text ?? ""; }, get over() { return a?.over ?? null; }, get checks() { return a?.checks ?? 0; }, get under() { return a ? under() : ""; }, get hint() { return a ? `${under()}. Click: the goal and the tasks` : ""; },
    set(e) { a = { text: one(e.text), checks: 0, note: "", over: null }; beat = e.replay ? -9 : now; }, check(e) { if (!a) return; a.checks = e.checks ?? a.checks + 1; a.note = one(e.reason).replace(/[.!]+$/, ""); beat = e.replay ? -9 : now; }, end(e) { if (!a) return; if (e.cleared) { a = null; return; } a.checks = Math.max(a.checks, e.checks ?? 0); a.note = one(e.reason).replace(/[.!]+$/, ""); a.over = e.met ? "met" : "off"; beat = e.replay ? -9 : now; },
    next() { if (a?.over) a = null; }, gone() { a = null; }, found(goal) { if (goal && !a) a = { text: one(goal.text), checks: goal.checks ?? 0, note: one(goal.reason).replace(/[.!]+$/, ""), over: null }; }, update(dt) { now += dt; },
    lamp(show) { return !a ? false : a.over === "off" ? "off" : a.over === "met" && !(show && show.t < show.c.strike) ? "met" : "wait"; },
    key(show, still, lit) {
      const t = show?.t, c = show?.c, held = a.over === "met" && show && t < c.strike, dark = held && t > c.breath, run = !held || dark || still ? 0 : clamp((t - c.gather) / Math.max(0.2, c.breath - c.gather)), flash = still ? 0 : a.over === "met" && show && t >= c.strike ? 1 - ease((t - c.strike) / 2.2) : 0, wake = still ? 0 : 1 - ease((now - beat) / 0.9);
      m = { run: Math.round(run * 90) / 90, flash: Math.round(flash * 40) / 40, wake: Math.round(wake * 24) / 24, lit }; return `${a.text}|${under()}|${a.checks}|${a.over}|${m.run}|${m.flash}|${m.wake}|${lit}`;
    },
    paint(g, w, h) {
      const met = a.over === "met", off = a.over === "off", z = Math.min(a.text ? 0.4 : 0.5, h * (a.text ? 0.36 : 0.42)), z2 = Math.max(0.274, z * (a.text ? 0.8 : 0.86)), x0 = 0.2, y1 = h * 0.43, y2 = h * 0.82, c = met ? [150, 255, 198] : off ? [200, 205, 210] : a.checks ? [255, 200, 120] : [180, 225, 245], ink = (k) => `rgba(${c.join()},${k})`;
      g.save(); g.beginPath(); g.roundRect(0.05, 0.05, w - 0.1, h - 0.1, 0.06); g.clip();
      if (m.run > 0) { const x = m.run * (w + 0.8), q = g.createLinearGradient(x - w * 0.9, 0, x + 0.9, 0); q.addColorStop(0, ink(0.06)); q.addColorStop(0.6, ink(0.12)); q.addColorStop(0.8, ink(0.2)); q.addColorStop(1, ink(0)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = `rgba(255,255,255,${0.75 * clamp(1.05 - m.run)})`; g.fillRect(x, 0, 0.03, h * 0.12); g.fillRect(x, h * 0.88, 0.03, h * 0.12); /* only along the edges: never behind a letter */ }
      const all = Math.max(m.flash, m.wake * 0.35); if (all > 0) { const q = g.createLinearGradient(0, h, 0, 0); /* bright at the edges, dark behind the words */ q.addColorStop(0, ink(all)); q.addColorStop(0.1, ink(all * 0.16)); q.addColorStop(0.94, ink(all * 0.1)); q.addColorStop(1, ink(all * 0.8)); g.fillStyle = q; g.fillRect(0, 0, w, h); } g.restore();
      const n = Math.min(w < 6 ? 3 : MOST, Math.max(1, a.checks)), s = z * 0.62, gap = s * 1.32, marks = n * gap, mx = w - 0.2 - marks + (gap - s) / 2; for (let i = 0; i < n; i++) { const last = i === n - 1, done = met && last; cube(g, mx + i * gap, y1 - z * 0.33 - s / 2, s, done ? GREEN : a.checks ? AMBER : DIM, done, a.checks > 0, m.flash); }
      rule(g, x0, w - 0.2, h * 0.545, 0.7); const head = met ? "Goal reached" : "Goal", col = met ? "#c4ffdc" : "#ffffff", x = put(g, head, x0, y1, z, { fixed: true, c: col }), free = w - 0.2 - marks - 0.12;
      if (!a.text) { if (!met || a.checks > 1) put(g, met ? `after ${plural(a.checks)}` : under(), x0, y2, z2, { w: 600, c: met ? "#e4f3ea" : a.checks && !off ? INK.amber : INK.soft, most: w - 0.4 }); } else if (met) { put(g, fit(g, a.text, z2, w - 0.4), x0, y2, z2, { w: 600, c: "#ffffff", most: w - 0.4 }); if (a.checks > 1) { const t = `after ${plural(a.checks)}`; if (x + 0.16 + wide(g, t, z2) < free) put(g, t, x + 0.16, y1, z2, { w: 500, c: "#e4f3ea" }); } }
      else { put(g, fit(g, a.text, z, free - x - 0.18), x + 0.18, y1, z, { w: 600, c: m.lit ? "#ffffff" : INK.light, most: free - x - 0.18 }); put(g, fit(g, under(), z2, w - 0.4), x0, y2, z2, { w: 600, c: a.checks && !off ? INK.amber : INK.soft, most: w - 0.4 }); }
    },
  };
  return api;
};
