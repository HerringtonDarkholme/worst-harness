// The next call takes the place of the last one: it comes down from above in eight columns, one a little after the other, and the old one goes out under it.
const at = (x) => Math.min(1, Math.max(0, x)), soft = (t) => 1 - (1 - at(t)) ** 3;
export const swap = ({ t, old, next, x, w, h, put }) => { const long = x + w, n = 8, wide = long / n; for (let i = 0; i < n; i++) { const k = (i / n) * 0.4, a = soft((t - k) / 0.6); if (a < 1) put(old, 0, h * 0.18 * a, 1 - at(a * 1.6), i * wide, wide + 0.5); if (a > 0) put(next, 0, -h * 0.7 * (1 - a), at(a * 1.4), i * wide, wide + 0.5); } };
swap.seconds = 0.34;
