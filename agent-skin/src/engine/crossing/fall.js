// The clock of the way into Falling Blocks. Everything falls by it, row by row as in the game: the pieces that build the wall, one after another from the ground up, and the long one, which is the last.
// It is counted in rows. A piece that lies from row n on is n - r rows above its place at row r.
//   usual               seconds of the way after which the cabinet is ready as a rule: what it took the last time (index.js). Not known yet: FIRST
//   lands(list)         the row from which each piece of the wall lies. list: [{ y, under: [index, ...] }], in an order in which each can fall straight to its place
//   BAR, END            the long piece comes in with row BAR, and lies with row END
//   fallen(t, usual)    { n, still }: rows gone by at this second of the way, and whether everything stands between two rows (when it falls too fast for that, any moment is as good). Until the usual moment one row is like the other, then each takes longer
//                       than the last. It never goes back, never comes to a stop, and never gets as far as END
//   rush(n)             { lasts, at(since) }: the cabinet is ready, and all that is missing drops, in the same order: the rows go by within `lasts` seconds
export const HIGH = 9, BAR = 22, END = BAR + HIGH, QUICK = 1.28; // rows of the well; so much faster than at first everything goes that comes after the long piece
const FIRST = 2.8, START = 0.05, EVEN = 18, MOST = END - 1, STEP = 0.07, LONGEST = 24, SHARE = 0.72; // seconds, for the first visit; the first row begins; rows until the usual moment; no row after this one before the cabinet is ready; seconds that a step takes; no wait is longer, next.js gives up before; so much of the wall lies at the usual moment, the rest keeps a late one alive
const curves = new Map(), curve = (usual) => {
  const S = Math.max(0.6, Math.min(12, usual || FIRST) - START); if (curves.has(S)) return curves.get(S); let a = 0.05, b = 50; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (c * Math.log(1 + ((LONGEST - START) / S - 1) * EVEN / c) < MOST - EVEN) a = c; else b = c; }
  const made = { gone(t) { const x = Math.max(0, Math.min(t, LONGEST) - START) / S; return Math.min(MOST - 1e-6, x <= 1 ? EVEN * x : EVEN + a * Math.log(1 + (x - 1) * EVEN / a)); }, when: (n) => START + S * (n <= EVEN ? n / EVEN : 1 + (a / EVEN) * (Math.exp((n - EVEN) / a) - 1)) }; curves.set(S, made); return made;
};
export function lands(list) {
  const out = []; list.forEach(({ y, under }, i) => { const q = i / Math.max(1, list.length - 1); out.push(Math.max(HIGH - y, Math.round(q < SHARE ? HIGH + (EVEN - HIGH) * q / SHARE : EVEN + (MOST - EVEN) * (q - SHARE) / (1 - SHARE)), ...under.map((u) => out[u]))); }); return out;
}
export function fallen(t, usual) {
  const { gone, when } = curve(usual), n = gone(t), i = Math.floor(n), from = when(i), long = when(i + 1) - from, step = Math.min(STEP, long), k = Math.max(0, Math.min(1, (t - from) / step));
  // quick rows are steps with a rest, as in the game. A long rest would look stuck, so the slower a row is, the more of it is an even glide
  const glide = Math.max(0, Math.min(1, (long - 0.3) / 0.7)); return { n: i + (1 - glide) * (1 - (1 - k) ** 3) + glide * (n - i), still: k === 1 || long < 0.1 };
}
export const rush = (n) => { const lasts = 0.1 + 0.01 * (END - n); return { lasts, at: (since) => { const q = Math.min(1, Math.max(0, since) / lasts); return n + (END - n) * (0.4 * q + 0.6 * q * q); } }; };
