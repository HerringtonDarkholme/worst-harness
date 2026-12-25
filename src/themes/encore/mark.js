// The answer under the pointer on the glass of the set: a string of the guitar under it, plucked. It swings between two pegs and the letters stay free.
const BRASS = "#ffd592";
export const answer = (g, { x0, x1, at, px }) => string(g, x0, x1, at, px);
/** The same string under any words on the glass that can be pressed, from x0 to x1; at: their line. */
export const string = (g, x0, x1, at, px) => {
  const y = at + px * 0.27, w = x1 - x0, r = Math.max(1.6, px * 0.065), high = Math.min(px * 0.115, w * 0.05); g.strokeStyle = g.fillStyle = BRASS; g.lineCap = "round";
  for (const [k, a, t] of [[1, 1, 0.05], [-1, 0.85, 0.045], [0.35, 0.4, 0.03], [-0.35, 0.4, 0.03]]) { g.globalAlpha = a; g.lineWidth = Math.max(1, px * t); g.beginPath(); g.moveTo(x0 + r, y); g.bezierCurveTo(x0 + w * 0.3, y - high * k * 1.33, x1 - w * 0.3, y - high * k * 1.33, x1 - r, y); g.stroke(); }
  g.globalAlpha = 1; for (const x of [x0 + r, x1 - r]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
};
