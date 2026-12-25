// The answer under the pointer on the rock: a bar of gold cubes under it, light above and dark below, on whole points like everything here.
const GOLD = ["#e8b02e", "#8c5c0c"], NOTCH = "#fff0a0";
export const answer = (g, { x0, x1, at, px }) => {
  const u = Math.max(2, Math.round(px * 0.085)), a = Math.round(x0), w = Math.round((x1 - x0) / u) * u, y = Math.round(at + px * 0.19); GOLD.forEach((c, i) => { g.fillStyle = c; g.fillRect(a, y + i * u, w, u); }); g.fillStyle = NOTCH; for (let x = 0; x < w; x += u * 8) g.fillRect(a + x, y, u, u);
};
