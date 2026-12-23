// The next call takes the place of the last one on parchment: a fire eats along the old line, sparks go up, and behind it the new line stands
// in ink that is still glowing and cools.
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const swap = ({ g, t, old, next, x, y, w, h, px, put, seed, base }) => {
  const long = x + w, front = -0.05 + 1.3 * (0.35 * t + 0.65 * t * t * (3 - 2 * t)), S = Math.max(5, px * 0.10), n = Math.ceil(long / S), edge = (u) => front + 0.007 * Math.sin(u * 61 + seed) + 0.004 * Math.sin(u * 173 + seed * 2 + t * 9);
  for (let i = 0; i < n; i++) { const u = (i * S) / long, d = edge(u) - u; if (d < 0) put(old, 0, 0, 1, i * S, S + 0.4); else put(next, 0, 0, smooth(0.02, 0.10, d), i * S, S + 0.4); }
  const band = (from, to, stops) => { const l = g.createLinearGradient(from * long, 0, to * long, 0); for (const [at, c] of stops) l.addColorStop(at, c); g.fillStyle = l; const left = Math.max(x, from * long); if (to * long > left) g.fillRect(left, y + 3, to * long - left, h - 6); };
  g.globalAlpha = base; band(front, front + 0.05, [[0, "rgba(18,7,2,.92)"], [0.3, "rgba(34,14,5,.6)"], [1, "rgba(40,18,6,0)"]]); // scorched before it burns
  g.save(); g.globalCompositeOperation = "lighter"; band(front - 0.30, front + 0.03, [[0, "rgba(255,120,20,0)"], [0.55, "rgba(255,110,20,.07)"], [0.84, "rgba(255,140,40,.22)"], [0.91, "rgba(255,180,80,.36)"], [1, "rgba(255,120,30,0)"]]);
  for (let i = 0; i < 26; i++) { // tongues of flame along the edge, each living for a moment
    const beat = t * 7 + hash(i + seed), k = Math.floor(beat), life = beat - k, u = front - 0.004 - 0.030 * hash(i * 7.7 + k), fx = u * long, tall = h * (0.35 + 0.65 * hash(i * 3.3 + k)) * Math.sin(Math.PI * (0.25 + 0.75 * life)), wide = px * (0.10 + 0.14 * hash(i * 5.1 + k)), foot = y + h - 5 - h * 0.35 * hash(i * 9.1 + k), lean = px * 0.18 * Math.sin(beat * 5 + i);
    const f = g.createLinearGradient(0, foot, 0, foot - tall); f.addColorStop(0, "rgba(255,236,170,.75)"); f.addColorStop(0.4, "rgba(255,150,40,.5)"); f.addColorStop(1, "rgba(200,40,5,0)"); g.globalAlpha = base * (1 - life * 0.6); g.fillStyle = f; g.beginPath(); g.moveTo(fx - wide, foot); g.quadraticCurveTo(fx - wide * 0.9 + lean * 0.4, foot - tall * 0.55, fx + lean, foot - tall); g.quadraticCurveTo(fx + wide * 1.1 + lean * 0.4, foot - tall * 0.45, fx + wide, foot); g.quadraticCurveTo(fx, foot + wide * 0.9, fx - wide, foot); g.fill();
  }
  for (let i = 0; i < 30; i++) { const u = hash(i * 2.3 + seed), life = (front - u) / 0.45; if (life <= 0 || life >= 1) continue; g.globalAlpha = base * (1 - life); g.fillStyle = life < 0.4 ? "#ffe6a8" : "#ff8a2a"; g.beginPath(); g.arc(u * long + Math.sin(life * 7 + i * 2) * px * 0.4 + life * px * 0.6, y + h * (0.6 - 1.25 * life), px * (0.025 + 0.045 * hash(i + seed)), 0, 7); g.fill(); }
  g.restore();
};
swap.seconds = 0.75;
