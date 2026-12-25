// The next call takes the place of the last one like a gear going in: the old line is left behind to the side, smeared by its own speed, a
// bar of light runs across, and the new one comes in fast and brakes.
export const swap = ({ g, t, old, next, x, y, w, h, px, put, base }) => {
  const go = Math.min(1, t / 0.55), a = go ** 2.2 * w * 0.62; for (let i = 5; i >= 0; i--) put(old, -a * (1 - i * 0.055 * go), 0, (1 - go) * (i ? 0.22 : 1)); // the smear, then the line itself
  const come = Math.max(0, (t - 0.28) / 0.72), k = 1 - (1 - come) ** 3.4, b = (1 - k) * w * 0.5 - Math.sin(come * Math.PI) * (come > 0.7 ? px * 0.10 : 0); if (come > 0) for (let i = 3; i >= 0; i--) put(next, b * (1 + i * 0.10), 0, k * (i ? 0.16 * (1 - k) * 4 : 1));
  const at = x + w * (1.06 - t * 1.25), wide = w * 0.16, l = g.createLinearGradient(at, 0, at + wide, 0); l.addColorStop(0, "rgba(255,226,180,.85)"); l.addColorStop(0.07, "rgba(255,166,76,.34)"); l.addColorStop(1, "rgba(255,120,30,0)"); g.globalAlpha = base * Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.8; g.fillStyle = l; g.fillRect(at, y + 3, wide, h - 6);
};
swap.seconds = 0.42;
