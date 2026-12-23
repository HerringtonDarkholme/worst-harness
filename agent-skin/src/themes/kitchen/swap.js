// The next call takes the place of the last one on the chalkboard: a damp cloth wipes the old line off, and behind it the new one is written in chalk.
const hash = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); }, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const swap = ({ g, t, old, next, x, y, w, h, px, put, seed, base }) => {
  const long = x + w, cloth = -0.08 + 1.2 * smooth(t / 0.62), pen = -0.02 + 1.08 * smooth((t - 0.3) / 0.7), from = Math.max(0, cloth) * long; put(old, 0, 0, 1, from, long - from); put(next, 0, 0, 1, 0, Math.min(1, pen) * long);
  if (cloth < 1.05) { const cx = cloth * long, bob = Math.sin(t * 34) * h * 0.16; g.globalAlpha = base * 0.10; g.fillStyle = "#dfeee6"; for (let i = 0; i < 5; i++) g.fillRect(Math.max(x, cx - px * 7), y + h * (0.12 + i * 0.17), px * 7 * (0.6 + 0.4 * hash(i + seed)), h * 0.07); g.globalAlpha = base; g.fillStyle = "#ffd24a"; g.beginPath(); g.roundRect(cx - px * 0.55, y + h * 0.1 + bob, px * 1.1, h * 0.72, px * 0.2); g.fill(); g.fillStyle = "#4aa86b"; g.fillRect(cx - px * 0.55, y + h * 0.1 + bob, px * 1.1, h * 0.17); }
  if (t > 0.3 && pen < 1) { g.globalAlpha = base; g.fillStyle = "#fffdf2"; g.save(); g.translate(pen * long, y + h * 0.5 + Math.sin(t * 90) * h * 0.13); g.rotate(-0.7); g.beginPath(); g.roundRect(0, -px * 0.09, px * 0.7, px * 0.18, px * 0.08); g.fill(); g.restore(); }
};
swap.seconds = 0.6;
