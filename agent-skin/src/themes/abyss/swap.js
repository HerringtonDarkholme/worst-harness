// The next call takes the place of the last one as water would do it: the old line comes loose, sways apart and rises with a few bubbles,
// while the edge of a sonar ring goes across and leaves the new one behind it, still trembling.
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const swap = ({ g, t, old, next, x, y, w, h, px, put, seed, base }) => {
  const front = -0.08 + 1.2 * (1 - (1 - t) ** 1.7), S = Math.max(14, px * 0.42), n = Math.ceil((x + w) / S);
  for (let i = 0; i < n; i++) {
    const u = (i * S) / (x + w), loose = smooth(u - 0.10, u + 0.34, front), sway = Math.sin(u * 23 + t * 7 + seed);
    if (loose < 1) put(old, sway * px * 0.22 * loose, -h * (0.55 + 0.35 * hash(i + seed)) * loose ** 1.5 + Math.sin(u * 40 + t * 9) * px * 0.05 * loose, (1 - loose) ** 1.4, i * S, S + 0.5);
    const come = smooth(u, u + 0.10, front), calm = smooth(u, u + 0.45, front + 0.18 * t); if (come > 0) put(next, 0, Math.sin(u * 34 - t * 15) * px * 0.10 * (1 - calm) * (1 - smooth(0.75, 1, t)), come, i * S, S + 0.5);
  }
  const at = x + w * front, ring = g.createLinearGradient(at - px * 2.6, 0, at + px * 0.25, 0); ring.addColorStop(0, "rgba(90,220,255,0)"); ring.addColorStop(0.86, "rgba(120,232,255,.30)"); ring.addColorStop(0.95, "rgba(225,252,255,.9)"); ring.addColorStop(1, "rgba(140,235,255,0)"); g.globalAlpha = base * 0.75 * (1 - smooth(0.9, 1.05, front)); g.fillStyle = ring; g.fillRect(at - px * 2.6, y + 3, px * 2.9, h - 6);
  for (let i = 0; i < 16; i++) { const u = hash(i * 3.1 + seed), life = (front - u) / 0.62; if (life <= 0 || life >= 1) continue; const r = px * (0.05 + 0.13 * hash(i + seed * 2)), bx = x + u * w + Math.sin(life * 9 + i) * px * 0.2, by = y + h * (0.75 - 1.35 * life); g.globalAlpha = base * Math.sin(Math.PI * life) * 0.8; g.strokeStyle = "#cdf6ff"; g.lineWidth = Math.max(1.4, r * 0.24); g.beginPath(); g.arc(bx, by, r, 0, 7); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(bx - r * 0.35, by - r * 0.35, r * 0.2, 0, 7); g.fill(); }
};
swap.seconds = 0.62;
