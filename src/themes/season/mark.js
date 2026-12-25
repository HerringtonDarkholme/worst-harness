// The answer under the pointer: a fine line of ink, and at its end the orange flower that she wears.
const flower = (g, x, y, r, petal, heart) => { g.fillStyle = petal; for (let i = 0; i < 9; i++) { g.save(); g.translate(x, y); g.rotate((i / 9) * Math.PI * 2); g.beginPath(); g.ellipse(0, -r * 0.62, r * 0.2, r * 0.42, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * 0.27, 0, 7); g.fill(); };
/** line: the ink of the line, petal and heart: the colours of the flower, rim: a dark edge for light ink on the picture */
export const answer = ({ line, petal, heart, rim = null }) => (g, { x0, x1, at, px, last }) => {
  const y = at + px * 0.2, h = Math.max(2, px * 0.06), c = [x1 + px * 0.5, at - px * 0.16, px * 0.36]; if (rim) { g.fillStyle = rim; g.fillRect(x0 - h, y - h, x1 - x0 + 2 * h, h * 3); if (last) { g.beginPath(); g.arc(c[0], c[1], c[2] * 1.16, 0, 7); g.fill(); } }
  g.fillStyle = line; g.fillRect(x0, y, x1 - x0, h); if (last) flower(g, ...c, petal, heart);
};
