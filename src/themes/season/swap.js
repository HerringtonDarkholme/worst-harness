// The next call comes like the next panel of a comic: a slanted cut runs across, the old line is thrown to the left, the new one shoots in and brakes.
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const swap = ({ g, t, old, next, x, y, w, h, px, put, seed, base }) => {
  const go = 1 - (1 - t) ** 3, cut = x + w * (1.06 - 1.2 * go), lean = h * 0.55, S = Math.max(20, px * 0.8);
  for (let i = 0; i * S < x + w; i++) { const from = i * S, mid = from + S / 2, gone = smooth(cut - px * 2, cut + px * 2, mid); if (gone < 1) put(old, -px * 5 * go * go, 0, (1 - gone) * (1 - go * 0.6), from, S + 0.5); if (gone > 0) put(next, px * 7 * (1 - go) ** 2, 0, gone, from, S + 0.5); }
  g.globalAlpha = base * (1 - smooth(0.7, 1, t)); g.fillStyle = "#fffdf6"; g.beginPath(); g.moveTo(cut + lean, y); g.lineTo(cut + lean + px * 0.5, y); g.lineTo(cut - lean + px * 0.5, y + h); g.lineTo(cut - lean, y + h); g.fill(); g.fillStyle = "#ff7f6b"; g.beginPath(); g.moveTo(cut + lean + px * 0.62, y); g.lineTo(cut + lean + px * 0.78, y); g.lineTo(cut - lean + px * 0.78, y + h); g.lineTo(cut - lean + px * 0.62, y + h); g.fill();
  g.strokeStyle = "#c0391f"; for (let i = 0; i < 9; i++) { const k = Math.abs(Math.sin(seed + i * 12.9898) * 43758.5) % 1, l = px * (2 + 5 * k), at = cut + px * (1 + 9 * ((k * 7) % 1)); g.globalAlpha = base * 0.28 * (1 - t); g.lineWidth = 1 + 2 * k; g.beginPath(); g.moveTo(at, y + h * (0.1 + 0.09 * i)); g.lineTo(at + l, y + h * (0.1 + 0.09 * i)); g.stroke(); }
};
swap.seconds = 0.34;
