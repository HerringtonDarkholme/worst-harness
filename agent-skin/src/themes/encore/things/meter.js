// The needle on the tape machine: how full the context is. In the red it is time to compact. The number stands beside it on tape.
import { damp, hit } from "./kit.js";
const RED = 0.725, SWING = 0.467; // where the red begins, as a share of the scale; half the angle of the scale
export const meter = ({ thing, sheet }) => {
  const body = thing("meter", 9.12, { tint: [0.80, 0.70, 0.60] }), s = sheet("meter", 12); let L = null, r = null, at = 0, v = 0;
  return {
    lay(layout) { L = layout; const u = L.u, D = L.deck, w = 86 * u, x = D[0] + (D[2] - D[0]) * 0.775, y = D[1] + (D[3] - D[1]) * 0.44; r = [x, y, x + w, y + w * 0.619]; body.at(r); },
    update(dt, st, { shown, used, warn, still }) {
      const to = used === null ? 0 : used < warn ? (used / warn) * RED : RED + ((used - warn) / (1 - warn)) * (1 - RED); if (still) at = to; else { const n = Math.min(4, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) { v += ((to - at) * 40 - v * 8) * (dt / n); at += v * (dt / n); } } const show = Math.min(1.03, Math.max(-0.02, at));
      s.at(r).draw(show.toFixed(3), (g, W, H) => { const k = W / 440, a = -SWING + 2 * SWING * show, R = 384 * k, cx = 221 * k, cy = 442 * k; g.beginPath(); g.roundRect(24 * k, 24 * k, 392 * k, 166 * k, 24 * k); g.clip(); for (const [dx, c, w] of [[4 * k, "rgba(60,30,10,.28)", 5 * k], [0, "#17110e", 4.4 * k]]) { g.beginPath(); g.moveTo(cx + dx, cy); g.lineTo(cx + dx + Math.sin(a) * R, cy - Math.cos(a) * R); g.strokeStyle = c; g.lineWidth = Math.max(1, w); g.stroke(); } }).alpha = shown;
    },
    pick(x, y, st, { used }) { return hit(r, x, y) ? { name: "usage", over: "meter", at: r, hint: used === null ? "Context: not known yet" : `Context: ${Math.round(used * 100)}% used${st.tokens && st.window ? `, ${Math.round(st.tokens / 1000)}k of ${Math.round(st.window / 1000)}k tokens` : ""}` } : null; },
  };
};
