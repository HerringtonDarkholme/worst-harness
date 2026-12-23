// The next call takes the place of the last one, always as a whole line: first the old one goes, as if the wood closed over it, then the new one comes up in its place.
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const swap = ({ t, old, next, h, put }) => { const out = smooth(t / 0.42), into = smooth((t - 0.46) / 0.54); if (out < 1) put(old, 0, -out * h * 0.12, 1 - out); else if (into > 0) put(next, 0, (1 - into) * h * 0.12, into); };
swap.seconds = 0.42;
