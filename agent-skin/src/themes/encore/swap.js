// The next call takes the place of the last one on the glass: the picture dips and comes back, as when a channel is changed. No light flashes.
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const swap = ({ t, old, next, put }) => { put(old, 0, 0, 1 - smooth(t / 0.45)); put(next, 0, 0, smooth((t - 0.35) / 0.65)); };
swap.seconds = 0.28;
