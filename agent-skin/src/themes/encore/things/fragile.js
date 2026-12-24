// A request that needs care carries the tape of a flight case.
import { FACE } from "../words.js";
export const fragile = ({ glassSheet, maps }) => {
  const s = glassSheet(); let L = null;
  return {
    lay(layout) { L = layout; },
    update(dt, st, { shown, glass, lay }) {
      const at = st.gate?.careful ? glass.span("allow") : null; if (!at) return void s.show(false); const w = Math.min((lay.R[2] - lay.R[0]) * 0.34, 260 * L.u + 40), h = w * 0.118, x = lay.R[2] - w - 20 * L.u, y = (at[0] + at[1]) / 2 - h * 0.7;
      s.at([x, y, x + w, y + h * 1.5]).draw(`${!!maps.fragile.image}`, (g, W, H) => { g.translate(W / 2, H / 2); g.rotate(-0.022); const i = maps.fragile.image; if (i?.width) g.drawImage(i, -W / 2, -h / 2, W, h); const px = h * 0.62; g.font = `700 ${px}px ${FACE}`; g.fillStyle = "#f3e2c4"; g.textAlign = "center"; try { g.letterSpacing = `${px * 0.12}px`; } catch { /* an old browser writes it closer */ } g.fillText("Fragile", 0, px * 0.35); }).alpha = shown;
    }, pick: () => null,
  };
};
