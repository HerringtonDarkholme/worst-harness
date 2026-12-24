// A new session: an empty white sleeve among the tapes. Its words are only pressed into the cardboard, with a number of its own.
import { FACE } from "../words.js";
import { hit, size } from "./kit.js";
export const sleeve = ({ thing, shadow, sheet }) => {
  const under = shadow(7.9, 0.75), body = thing("sleeve", 8, { tint: [0.70, 0.66, 0.60] }), s = sheet("sleeve", 9); let L = null, r = null;
  return {
    lay(layout) { L = layout; const u = L.u, w = 104 * u, x = L.upright[2] + 20 * u, y = L.upright[3]; r = [x, y - w * 0.964, x + w, y]; body.at(r); under.at([r[0] - 8 * u, y - 9 * u, r[2] + 12 * u, y + 9 * u]); },
    update(dt, st, { shown, over }) {
      const on = over === "sleeve", number = `${st.sessions.length + 1}`.padStart(7, "0"), px = size(L, 16, 12); s.at(r).draw(`${number}|${on}`, (g, w, h) => { if (on) { g.fillStyle = "rgba(255,250,235,.16)"; g.fillRect(0, 0, w, h); } g.translate(w * 0.5, h * 0.50); g.rotate(-0.035); g.textAlign = "center"; const put = (t, y, p) => { g.font = `600 ${p}px ${FACE}`; g.fillStyle = "rgba(255,255,255,.55)"; g.fillText(t, 0.9, y + 1); g.fillStyle = "#1f1a15"; g.fillText(t, 0, y); }; put("New session", 0, Math.min(px, w * 0.158)); g.globalAlpha = 0.7; put(number, h * 0.36, Math.max(9, px * 0.62)); }).alpha = shown;
    },
    pick(x, y) { return hit(r, x, y) ? { name: "fresh", over: "sleeve", at: r, hint: "Start a new session. This one stays in its box" } : null; },
  };
};
