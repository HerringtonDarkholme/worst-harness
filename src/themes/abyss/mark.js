// The answer under the pointer on the pane: a scale is laid under it, with lines like those of the instruments. Nothing lies behind the letters.
const LAMP = "#ffd9a8";
export const answer = (g, { x0, x1, at, px }) => {
  const y = Math.round(at + px * 0.2), step = px * 0.3, n = Math.max(4, Math.round((x1 - x0) / step)), thin = Math.max(1.7, px * 0.06); g.fillStyle = LAMP; g.fillRect(x0, y, x1 - x0, thin);
  for (let i = 0; i <= n; i++) { const long = i % 5 === 0 || i === n; g.globalAlpha = long ? 1 : 0.8; g.fillRect(x0 + ((x1 - x0 - thin) * i) / n, y, thin, px * (long ? 0.27 : 0.16)); }
};
