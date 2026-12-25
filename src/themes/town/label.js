// What a thing of the station says of itself: a luggage label of brown paper on a loop of string. The lamp is above, so its shadow lies below.
export const PAPER = "#f1ddb2", eye = (px) => px * 1.5; // eye: the room that the hole and its ring take at the left

/** The label, w by h, from x, y; the words begin eye(px) from its left edge. */
export const label = (g, x, y, w, h, px) => {
  const cut = Math.min(h * 0.32, px * 0.8), hx = x + px * 0.78, hy = y + h / 2, r = px * 0.17, path = () => { g.beginPath(); g.moveTo(x + cut, y); g.lineTo(x + w - 1.5, y); g.quadraticCurveTo(x + w, y, x + w, y + 1.5); g.lineTo(x + w, y + h - 1.5); g.quadraticCurveTo(x + w, y + h, x + w - 1.5, y + h); g.lineTo(x + cut, y + h); g.lineTo(x, y + h - cut); g.lineTo(x, y + cut); g.closePath(); };
  g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 5; g.shadowOffsetY = 2.5; path(); g.fillStyle = PAPER; g.fill(); g.restore();
  g.save(); path(); g.clip(); const c = g.createLinearGradient(0, y, 0, y + h); c.addColorStop(0, "rgba(255,250,232,.55)"); c.addColorStop(0.4, "rgba(255,250,232,0)"); c.addColorStop(1, "rgba(122,74,28,.16)"); g.fillStyle = c; g.fillRect(x, y, w, h);
  let n = 41; const q = () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); g.lineWidth = 0.6; for (let i = 0; i < Math.min(400, (w * h) / 70); i++) { const a = x + q() * w, b = y + q() * h, l = 2 + q() * 5; g.strokeStyle = q() < 0.5 ? "rgba(120,78,36,.20)" : "rgba(255,252,240,.34)"; g.beginPath(); g.moveTo(a, b); g.lineTo(a + l, b + (q() - 0.5) * 2); g.stroke(); }
  g.strokeStyle = "rgba(96,56,20,.45)"; g.lineWidth = 1; path(); g.stroke(); g.restore();
  g.beginPath(); g.arc(hx, hy, r * 2.1, 0, 7); g.fillStyle = "#b23a28"; g.fill(); g.lineWidth = 0.8; g.strokeStyle = "rgba(70,16,8,.6)"; g.stroke(); g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fillStyle = "#1a1512"; g.fill(); // the ring that keeps the hole from tearing
  g.lineCap = "round"; for (const [col, wide, off] of [["#6d5636", Math.max(1.6, px * 0.1), 0], ["#dcc79c", Math.max(0.8, px * 0.045), -0.4]]) { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); g.moveTo(hx, hy + off); g.bezierCurveTo(hx - px * 0.5, hy - px * 0.5 + off, x - px * 0.1, y + px * 0.1 + off, x - px * 0.3, y - px * 0.16 + off); g.moveTo(hx, hy + off); g.bezierCurveTo(hx - px * 0.45, hy + px * 0.04 + off, x + px * 0.05, y + px * 0.36 + off, x - px * 0.3, y - px * 0.16 + off); g.stroke(); }
};
