// The answer under the pointer: a row of small stones is full under it. Allow has the green ones, Deny the red ones, as the keys on the ledge, everything else the pale blue of the long bar.
const STONES = { allow: ["#3fbf86", "#b8f5d6"], deny: ["#d8574c", "#ffc9c0"], other: ["#5aa9dc", "#cdeaff"] };
export const answer = (g, { x0, x1, at, px, choice }) => {
  const [body, edge] = STONES[choice] ?? STONES.other, w = x1 - x0, n = Math.max(4, Math.round(w / (px * 0.42))), gap = Math.max(1, px * 0.05), one = (w - gap * (n - 1)) / n, y = Math.round(at + px * 0.21), h = Math.max(3, px * 0.15), rim = Math.max(1, px * 0.035);
  for (let i = 0; i < n; i++) { const x = x0 + i * (one + gap); g.fillStyle = body; g.fillRect(x, y, one, h); g.fillStyle = edge; g.fillRect(x, y, one, rim); g.fillRect(x, y, rim, h); }
};
