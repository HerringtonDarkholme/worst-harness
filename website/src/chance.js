// Chance with a seed: the same seed plays the same demo, for tests and films (?seed=7).
export function chance(seed = (Math.random() * 2 ** 31) | 0) {
  let a = (seed | 0) + 0x6d2b79f5; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.seed = seed; r.int = (from, to) => from + Math.floor(r() * (to - from + 1)); r.pick = (list) => list[Math.floor(r() * list.length)]; r.yes = (p) => r() < p;
  r.shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; r.some = (list, n) => { const take = new Set(r.shuffle(list.map((_, i) => i)).slice(0, n)); return list.filter((_, i) => take.has(i)); }; // some keep their order
  /** Deals every entry once before one comes again, and never the same twice in a row. */ r.deck = (list) => { let left = [], last; return (ok = () => true) => { if (!left.some(ok)) left = [...left, ...r.shuffle(list.filter((x) => !left.includes(x)))]; const i = Math.max(0, left.findIndex((x) => ok(x) && x !== last)); return (last = left.splice(i, 1)[0]); }; };
  return r;
}
