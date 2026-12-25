// The oscilloscope on the pile of sets: what the agent puts out, as lines. Every line is a second and a half of the real session: words raise it softly, a tool call makes one sharp point. The newest is in front.
// Without work the lines are flat.
import { damp, part } from "./kit.js";
const WORDS = ["Working", "Waiting", "Ready"], LINES = 15, STEPS = 64, SPAN = 1.5, TUBE = [0.078, 0.085, 0.735, 0.835];
export const scope = ({ thing, shadow, sheet, strip, game, still }) => {
  const body = thing("scope", 3.95, { lit: { z: -100, thick: 0.42, own: 0.60, soft: true } }), s = sheet("scope", 9); let L = null, r = null, top = null, side = 0, line = new Float32Array(STEPS), at = 0, seen = 0, tick = 0, calm = 99, from = null, long = 0; const rows = Array.from({ length: LINES }, () => new Float32Array(STEPS));
  const bump = (high, wide) => { const c = (at / SPAN) * STEPS; for (let i = 0; i < STEPS; i++) line[i] += high * Math.exp(-(((i - c) / wide) ** 2)) * (0.7 + 0.6 * Math.random()); };
  const off = game.on((e) => { if (e.replay || (still && e.type !== "tool")) return; if (e.type === "tool") { bump(1.15, 0.8); calm = 0; if (still) { line.high = 1; rows.pop(); rows.unshift(line); line = new Float32Array(STEPS); seen++; } } else if (e.type === "text.stream" || e.type === "text") { const more = (e.text ?? "").length - (e.id === from ? long : 0); if (more > 0) { bump(Math.min(0.62, 0.10 + more / 260), 2.6); calm = 0; } from = e.id; long = (e.text ?? "").length; } });
  return {
    lay(layout) { L = layout; top = null; },
    update(dt, st, { shown, pile, alone, over }) { // pile: the highest set; alone: no other one stands beside it, so this one goes over its middle
      const u = L.u, w = 122 * u, h = w * 0.699, there = alone ? pile[0] + (pile[2] - pile[0]) * 0.5 - w * 0.5 : L.W - 192 * u, y = pile[1] + 3 * u; if (top === null || still) [top, side] = [y, there]; top = damp(top, y, 6, dt); side = damp(side, there, 6, dt); const x = side; r = [x, top - h, x + w, top]; body.at(r);
      const works = st.working && !st.gate && !st.ask && !st.plan; if (still) at = SPAN / 2; else { at += dt; calm += dt; } tick += dt; if (!still && st.rate > 0 && works) bump(Math.min(0.10, st.rate / 1400) * (0.5 + Math.random()), 1.6);
      if (at >= SPAN) { at = 0; if (calm < SPAN * LINES + 2) { line.high = Math.max(...line) * 3; rows.pop(); rows.unshift(line); line = new Float32Array(STEPS); } else line.fill(0); }
      if (tick > 1 / 15 || !s.mesh.visible) { tick = 0; const k = still ? `still ${seen}` : calm < SPAN * (LINES + 2) ? Math.round(at * 15) + rows[0][0] : "flat"; s.at(part(r, TUBE)).draw(`${k}|${calm > 30 ? 0 : Math.round(calm * 4)}`, (g, W, H) => {
        const x0 = W * 0.10, x1 = W * 0.90, step = (H * 0.66) / (LINES - 1), lift = H * 0.20, shift = (at / SPAN) * step; g.beginPath(); g.roundRect(0, 0, W, H, H * 0.09); g.clip(); g.fillStyle = "rgba(210,225,235,.035)"; g.fillRect(0, 0, W, H); g.lineJoin = "round"; g.lineWidth = Math.max(0.8, 0.9 * u);
        for (let i = LINES - 1; i >= 0; i--) { const y = H * 0.89 - i * step - shift * 0.999, a = i === LINES - 1 ? 1 - at / SPAN : 1; g.beginPath(); for (let n = 0; n < STEPS; n++) { const v = Math.min(1.25, rows[i][n]), X = x0 + ((x1 - x0) * n) / (STEPS - 1), Y = y - v * lift; if (n) g.lineTo(X, Y); else g.moveTo(X, Y); } g.save(); g.lineTo(x1, y + step); g.lineTo(x0, y + step); g.closePath(); g.fillStyle = "#0a0c0c"; g.fill(); g.restore(); g.beginPath(); for (let n = 0; n < STEPS; n++) { const X = x0 + ((x1 - x0) * n) / (STEPS - 1), Y = y - Math.min(1.25, rows[i][n]) * lift; if (n) g.lineTo(X, Y); else g.moveTo(X, Y); } g.strokeStyle = `rgba(226,236,238,${(0.30 + 0.55 * Math.min(1, rows[i].high ?? 0)) * a})`; g.stroke(); }
      }); } s.alpha = shown;
      const word = st.working || st.resting ? (works ? "Working" : "Waiting") : "Ready"; for (const t of [word, ...WORDS.filter((t) => t !== word)]) { const l = strip(`working ${t}`, t, [(r[0] + r[2]) / 2 - 14 * u, r[1] + (r[3] - r[1]) * 0.95], 15, { n: 4, most: w * 0.7, lit: t === word && over === "scope", shown, tilt: 0.012, like: "thing working" }); if (t !== word) l.show(false); } // all three lie ready, so that none has to be made at the moment of a request
    },
    pick(x, y, st) { return hit(r, x, y) ? { name: null, cursor: "look", over: "scope", at: r, hint: st.working ? `What the agent puts out${st.rate ? `, ${Math.round(st.rate)} tokens a second` : ""}` : "Quiet: nothing is put out now" } : null; }, dispose: off,
  };
};
const hit = (r, x, y) => r && x > r[0] && x < r[2] && y > r[1] && y < r[3];
