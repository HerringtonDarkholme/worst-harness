// What the session has cost, written on a bank note of no country that hangs on a hook.
import { MARKER, scrawl } from "../words.js";
import { ease, hit, size } from "./kit.js";
export const note = ({ thing, sheet, still }) => {
  const line = sheet("line", 6), body = thing("note", 8.25, { tint: [0.98, 0.905, 0.81] }), s = sheet("cost", 12); let L = null, r = null, down = 0, was = null;
  const text = (c) => (c >= 100 ? `$${Math.round(c)}` : `$${c.toFixed(2)}`);
  return {
    lay(layout) { L = layout; },
    update(dt, st, { shown, over }) {
      const c = st.session.cost, on = c !== undefined && c !== null; down = still ? +on : Math.min(1, Math.max(0, down + (on ? dt : -dt) / 0.9)); if (down <= 0) { body.show(false); line.show(false); s.show(false); r = null; return; } if (on) was = c;
      const u = L.u, w = 96 * u, h = w * 0.992, x = L.prism[0] - 168 * u, y = -9 * u - (1 - ease(down)) * (h + 40 * u); r = [x, y, x + w, y + h]; body.at(r); line.at([x + w * 0.10, 0, x + w * 0.24, Math.max(1, y + 2 * u)]).draw("", (g, W, H) => { g.fillStyle = "rgba(225,215,200,.55)"; g.fillRect(W * 0.58, 0, Math.max(0.8, 0.8 * u), H); }).alpha = shown;
      const px = size(L, 20), t = text(was ?? 0); s.at(r).draw(`${t}|${over === "note"}`, (g, W, H) => { g.translate(W * 0.50, H * 0.665); g.rotate(0.235); scrawl(g, t, 0, px * 0.34, px, MARKER, "center"); }).alpha = shown;
    },
    pick(x, y) { return r && hit([r[0], r[1] + (r[3] - r[1]) * 0.35, r[2], r[3]], x, y) ? { name: "usage", over: "note", at: r, hint: "What this session has cost, an estimate. Click: usage and limits" } : null; },
  };
};
