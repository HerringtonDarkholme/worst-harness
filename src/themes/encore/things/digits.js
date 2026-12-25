// Red digits behind the glass in the foot of the amplifier (models/display.js): how long this work has run, and what is left of the two limits.
import { print } from "../words.js";
import { createDisplay } from "../models/display.js";
import { damp, hit, segments } from "./kit.js";
const clock = (t) => { const s = Math.floor(t), p = (n) => `${n}`.padStart(2, "0"); return s < 3600 ? `${p(Math.floor(s / 60))}:${p(s % 60)}` : `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}`; }, share = (v) => `${Math.min(99, Math.round(v * 100))}`.padStart(2, " ");
export const digits = (kit) => {
  const face = createDisplay(kit); let L = null, r = null, glow = 0;
  let timed = true; return {
    /** Does it show the running time? Not where there is too little room for it: then the foot of the glass says it. */ get timed() { return timed; },
    lay(layout) { L = layout; const [, b, , d] = L.amp, h = d - b, k = L.u; r = [L.panel[0] - 1 * k, b + h * 0.792, L.W - 15 * k, b + h * 0.963]; timed = r[3] - r[1] > 40; face.lay(L, r); }, // free of the edge of the window: a thing that ends there would look cut off
    update(dt, st, { shown, round }) {
      const five = st.known.mana ? share(st.mana) : "--", seven = st.known.week ? share(st.week) : "--", time = clock(round.time), live = st.working || st.resting;
      glow = kit.still ? 1 : damp(glow, live ? 1 : 0.80, 2.2, dt); face.lit = glow * shown;
      face.write(`${time}|${five}|${seven}`, (g, w, h) => {
        const k = L.u, px = timed ? Math.max(10.5, 12.5 * k) : Math.max(10, Math.min(h * 0.52, w * 0.10)), big = timed ? Math.min(h * 0.50, w * 0.088) : Math.min(h * 0.60, w * 0.112), y = timed ? h * 0.95 - big : (h - big) / 2, say = (t, x, at) => { g.font = print(px * 0.96); g.fillStyle = "#d2bda8"; g.fillText(t, x, at); return x + g.measureText(t).width; }, on = "#ff4a30", off = "rgba(255,59,38,.085)";
        const cells = timed ? [["Running", time, w * 0.030], ["5 h left", five, w * 0.415], ["7 d left", seven, w * 0.725]] : [["5 h", five, w * 0.02], ["7 d", seven, w * 0.53]];
        for (const [name, value, x] of cells) { const from = timed ? x : say(name, x, h / 2 + px * 0.34) + px * 0.35; if (timed) say(name, x, h * 0.04 + px * 0.86); const e = segments(g, value, from + big * 0.08, y, big, on, off); if (value !== time && value !== "--") say("%", e - big * 0.10, y + big * 0.96); }
      });
    },
    dispose() { face.dispose(); },
    pick(x, y, st) { if (!hit(r, x, y)) return null; const k = (x - r[0]) / (r[2] - r[0]); return { name: "usage", over: "digits", at: r, hint: timed && k < 0.38 ? "How long this work has run. Click: usage and limits" : k < (timed ? 0.69 : 0.5) ? `${st.known.mana ? `${Math.round(st.mana * 100)}% left` : "Not known yet"} of the five hours. Click: usage and limits` : `${st.known.week ? `${Math.round(st.week * 100)}% left` : "Not known yet"} of the seven days. Click: usage and limits` }; },
  };
};
