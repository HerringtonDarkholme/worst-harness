// The next call takes the place of the last one: the old words break into pixels, coarse ones first, and the new ones come together the same way behind them.
const at = (x) => Math.min(1, Math.max(0, x)), rough = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const swap = ({ t, old, next, x, w, h, put }) => { const long = x + w, step = Math.max(8, h * 0.5), n = Math.ceil(long / step); for (let i = 0; i < n; i++) { const k = (i / n) * 0.55 + rough(i) * 0.12, a = at((t - k) / 0.16), from = i * step, wide = Math.min(step + 0.5, long - from); if (a < 0.5) put(old, 0, 0, 1 - a * 2, from, wide); else put(next, 0, 0, a * 2 - 1, from, wide); } };
swap.seconds = 0.36;
