// The answer under the pointer on the windscreen: the amber line of the dashboard, cut like its displays, with three strokes that run out behind the last word.
const AMBER = "#ffae66";
export const answer = (g, { x0, x1, at, px, last }) => {
  const y = at + px * 0.2, h = Math.max(2, px * 0.075), lean = (x, top, low, w) => { const k = (low - top) * 0.36; g.beginPath(); g.moveTo(x + k, top); g.lineTo(x + k + w, top); g.lineTo(x + w, low); g.lineTo(x, low); g.fill(); };
  g.fillStyle = AMBER; lean(x0, y, y + h, x1 - x0); if (last) [1, 0.6, 0.3].forEach((a, i) => { g.globalAlpha = a; lean(x1 + px * (0.24 + i * 0.2), y - px * 0.24, y + h, px * 0.09); });
};
