// The answer under the pointer: a stroke of the quill under it, thin where the pen sets down, broad in the middle, with a curl where it is lifted. Nothing lies behind the letters.
const GOLD = "#f3c67e";
export const answer = (g, { x0, x1, at, px, last }) => {
  const y = at + px * 0.24, w = x1 - x0, dip = Math.min(px * 0.07, w * 0.02), thin = Math.max(0.7, px * 0.02), broad = Math.max(2, px * 0.095), end = last ? x1 : x1 - 1; g.fillStyle = g.strokeStyle = GOLD; g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + w * 0.3, y - dip, x0 + w * 0.6, y + dip, end, y); g.lineTo(end, y + thin); g.bezierCurveTo(x0 + w * 0.6, y + dip + broad, x0 + w * 0.3, y - dip + broad, x0, y + thin * 0.5); g.closePath(); g.fill(); if (!last) return;
  g.lineWidth = Math.max(1.4, px * 0.045); g.beginPath(); g.moveTo(x1 - px * 0.05, y + thin * 0.5); g.bezierCurveTo(x1 + px * 0.45, y - px * 0.02, x1 + px * 0.78, y - px * 0.24, x1 + px * 0.56, y - px * 0.36); g.bezierCurveTo(x1 + px * 0.38, y - px * 0.44, x1 + px * 0.28, y - px * 0.16, x1 + px * 0.52, y - px * 0.12); g.stroke();
};
