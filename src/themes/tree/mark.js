// The answer under the pointer on the bark: a young shoot grows along under it and has a leaf at its end.
const STEM = "#4a5a1c", LEAF = "#55752a", VEIN = "#33480f";
const leaf = (g, x, y, long, turn) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = LEAF; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(long * 0.25, -long * 0.42, long * 0.75, -long * 0.34, long, 0); g.bezierCurveTo(long * 0.7, long * 0.26, long * 0.25, long * 0.3, 0, 0); g.fill(); g.strokeStyle = VEIN; g.lineWidth = long * 0.06; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.08, long * 0.86, 0); g.stroke(); g.restore(); };
export const answer = (g, { x0, x1, at, px, last }) => {
  const y = at + px * 0.24, w = x1 - x0, end = last ? x1 + px * 0.16 : x1, tip = last ? y - px * 0.12 : y; g.strokeStyle = STEM; g.lineCap = "round"; g.lineWidth = Math.max(2, px * 0.07);
  g.beginPath(); g.moveTo(x0, y + px * 0.03); g.bezierCurveTo(x0 + w * 0.3, y - px * 0.05, x1 - w * 0.35, y + px * 0.09, end, tip); g.stroke(); if (last) { leaf(g, end - px * 0.03, tip, px * 0.52, -0.62); leaf(g, end - px * 0.2, tip + px * 0.08, px * 0.34, 0.3); }
};
