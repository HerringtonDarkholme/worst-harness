// Red digits in the dark strip under the amplifier's panel: how long this work has run, and what is left of the two limits.
import { FACE } from "../words.js";
import { hit, part, segments } from "./kit.js";
const clock = (t) => { const s = Math.floor(t), p = (n) => `${n}`.padStart(2, "0"); return s < 3600 ? `${p(Math.floor(s / 60))}:${p(s % 60)}` : `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}`; }, share = (v) => `${Math.min(99, Math.round(v * 100))}`.padStart(2, " ");
export const digits = ({ sheet }) => {
  const s = sheet("digits", 12); let L = null, r = null;
  let timed = true; return {
    /** Does it show the running time? Not where there is too little room for it: then the foot of the glass says it. */ get timed() { return timed; },
    lay(layout) { L = layout; const [, b, , d] = L.amp, h = d - b; r = [L.panel[0] + 4 * L.u, b + h * 0.797, L.W - 8 * L.u, b + h * 0.957]; timed = r[3] - r[1] > 38; },
    update(dt, st, { shown, round }) {
      const five = st.known.mana ? share(st.mana) : "--", seven = st.known.week ? share(st.week) : "--", time = clock(round.time), live = st.working || st.resting;
      s.at(r).draw(`${time}|${five}|${seven}|${live}`, (g, w, h) => {
        g.fillStyle = "#080404"; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.10); g.fill(); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(255,200,170,.08)"); v.addColorStop(0.25, "rgba(255,200,170,.01)"); v.addColorStop(1, "rgba(0,0,0,.2)"); g.fillStyle = v; g.fill(); g.strokeStyle = "rgba(190,160,130,.20)"; g.lineWidth = 1; g.stroke();
        const px = timed ? Math.max(10.5, 13 * L.u) : Math.max(10, h * 0.44), big = timed ? Math.min(h * 0.44, w * 0.088) : h * 0.46, y = timed ? h * 0.90 - big : (h - big) / 2, say = (t, x, at, c = "#cdb7a2") => { g.font = `600 ${px}px ${FACE}`; g.fillStyle = c; g.fillText(t, x, at); return x + g.measureText(t).width; }, on = "#ff5038";
        const cells = timed ? [["Running", time, w * 0.045], ["5 h left", five, w * 0.415], ["7 d left", seven, w * 0.715]] : [["5 h", five, w * 0.03], ["7 d", seven, w * 0.53]];
        for (const [name, value, x] of cells) { const from = timed ? x : say(name, x, h / 2 + px * 0.34) + px * 0.35; if (timed) say(name, x, h * 0.10 + px * 0.86); const e = segments(g, value, from + big * 0.08, y, big, value === time && !live ? "#e04a35" : on); if (value !== time && value !== "--") say("%", e - big * 0.10, y + big * 0.96); }
      }).alpha = shown;
    },
    pick(x, y, st) { if (!hit(r, x, y)) return null; const k = (x - r[0]) / (r[2] - r[0]); return { name: "usage", over: "digits", at: r, hint: timed && k < 0.38 ? "How long this work has run. Click: usage and limits" : k < (timed ? 0.69 : 0.5) ? `${st.known.mana ? `${Math.round(st.mana * 100)}% left` : "Not known yet"} of the five hours. Click: usage and limits` : `${st.known.week ? `${Math.round(st.week * 100)}% left` : "Not known yet"} of the seven days. Click: usage and limits` }; },
  };
};
