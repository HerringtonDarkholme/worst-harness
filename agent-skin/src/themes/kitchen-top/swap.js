// The next call takes the place of the last one on the paper: the old ink dries up from the left, and behind it the new line is written.
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const swap = ({ t, old, next, x, w, put }) => { const long = x + w, away = 1.1 * smooth(t / 0.55), pen = 1.05 * smooth((t - 0.25) / 0.75); put(old, 0, 0, 1, Math.min(1, away) * long, Math.max(0, 1 - away) * long); put(next, 0, 0, 1, 0, Math.min(1, pen) * long); };
swap.seconds = 0.4;
