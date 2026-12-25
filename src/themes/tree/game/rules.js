// The game on top of the movement: acorns, the hole, chains of jumps, beetles, gusts and what the agent brings. Pure: numbers in, numbers out.
//   Acorns are worth more the more are brought to the hole at once. A chain counts limbs in a row, each reached by a jump and none twice; the bough ends it.
//   A beetle takes one acorn if it is run into, and flies off if it is jumped on. Fresh leaves of the agent are springy and drop a sunny acorn. Nobody loses.
import { clamp, createRunner, createWays, pointOn } from "./move.js";
import { CURVES, HOLE, LEFT } from "./limbs.js";
const CATCH = 0.36, NUTS = 7, THIN = 0.135; // acorns hang below thin limbs only, as on an oak. They are caught from the limb and from below.
export const load = (n, extra = 0) => Math.round((n + extra) * (1 + 0.5 * Math.max(0, n - 1))); // 1, 3, 6, 10, 15 ...

export function createRules({ rand = Math.random, best = 0, say: tell = () => {} } = {}) {
  const ways = createWays(CURVES), [bough, trunk] = ways, limbs = ways.filter((w) => w !== bough && !w.climb), p = {};
  const G = { score: 0, best, nuts: [], bugs: [], springs: [], carry: [], chain: [], longest: 0, safe: 0, gold: 40, bug: 25, time: 0, stored: 0, record: false };
  const say = (type, e = {}) => tell({ type, x: run.S.x, y: run.S.y, ...e }), add = (n) => { G.score += n; if (G.score > G.best) { if (!G.record && G.best > 0) { G.record = true; say("record"); } G.best = G.score; } };
  const endChain = () => { if (G.chain.length > 2) { G.longest = Math.max(G.longest, G.chain.length); say("chain.end", { n: G.chain.length }); } G.chain = []; };
  const run = createRunner({ ways, left: LEFT, say: (type, e) => {
    if (type === "land" && e.way.climb) return say("grab"); if (type !== "land") return say(type);
    say("land"); if (e.way === bough) return endChain(); if (e.way === e.from) return; if (G.chain.includes(e.way.id)) { endChain(); G.chain = [e.way.id]; return; }
    G.chain.push(e.way.id); const n = G.chain.length; if (n > 1) { add(n * 2); say("chain", { n, all: n === limbs.length }); } if (n === limbs.length) { add(100); endChain(); }
  } });
  const S = run.S;
  // Sky or leaves are behind a hanging acorn, never thick bark: there it would look stuck on.
  const bark = (x, y) => { const o = {}; return ways.some((w) => { for (let s = 0; s <= w.len; s += 0.12) { pointOn(w, s, o); if (w.climb ? x > o.x - 0.3 && Math.abs(y - o.y) < 0.12 : o.r > 0.1 && Math.hypot(x - o.x, y - o.y + o.r) < o.r + 0.1) return true; } return false; }); };
  const nut = (kind = "acorn", w = null, s = null) => { for (let i = 0; i < 60; i++) { const way = w ?? limbs[Math.floor(rand() * limbs.length)], at = s ?? 0.3 + rand() * (way.len - 0.4), q = pointOn(way, at, p); if (!w && (G.nuts.some((n) => Math.hypot(n.x - q.x, n.base - q.y) < 0.8) || Math.hypot(S.x - q.x, S.y - q.y) < 0.9)) continue; if (!w && q.r > THIN) continue; const from = q.y - 1.8 * q.r, n = { kind, way, s: at, x: q.x, y: from - 0.32, base: q.y, from, age: 0, life: kind === "gold" ? 14 : Infinity }; if (!w && bark(n.x, n.y)) continue; G.nuts.push(n); return n; } return null; };
  const near = (x, y, thick = 9) => { let best = null, d0 = 9; for (const w of limbs) for (let s = 0.2; s < w.len; s += 0.15) { const q = pointOn(w, s, p), d = Math.hypot(q.x - x, q.y - y); if (d < d0 && q.r <= thick) { d0 = d; best = { way: w, s, x: q.x, y: q.y }; } } return best; };
  const beetle = (x, y) => { if (G.bugs.length > 2) return; let at = x === undefined ? null : near(x, y); if (!at) { const w = limbs.filter((q) => q !== S.way && q.len > 1.4 && !G.bugs.some((b) => b.way === q)); if (!w.length) return; at = { way: w[Math.floor(rand() * w.length)] }; at.s = at.way.len * (0.3 + rand() * 0.5); } G.bugs.push({ way: at.way, s: at.s, v: 0.28, x: 0, y: 0, slope: 0, face: 1, age: 0 }); say("beetle"); };
  const start = (w = ways.find((q) => q.name === "low")) => { run.place(w, w.len * 0.46); };
  start(); nut("acorn", S.way, S.s + 0.9); while (G.nuts.length < NUTS) nut();
  return {
    G, S, run, ways, limbs, nut, beetle, start,
    /** What the agent does. type: "leaf" | "fruit" | "bug" | "fixed", with x and y of the picture if known. */
    event(e) { if (e.type === "bug") return beetle(e.x, e.y); if (e.type === "fixed") { const b = G.bugs.shift(); if (b) say("beetle.off", { x: b.x, y: b.y }); return; } const at = e.x === undefined ? null : near(e.x, e.y, THIN); if (e.type === "leaf") { const n = nut("sun", at?.way, at?.s); if (n) { G.springs.push({ way: n.way, s: n.s, x: n.x, y: n.base, age: 0 }); if (G.springs.length > 4) G.springs.shift(); say("gift", { x: n.x, y: n.y }); } } if (e.type === "fruit") { const n = nut("fruit", at?.way, at?.s); if (n) say("gift", { x: n.x, y: n.y }); } },
    update(dt, { ix = 0, iy = 0, push = 0 } = {}) {
      G.time += dt; G.safe = Math.max(0, G.safe - dt); const falling = S.mode === "air" && S.vy < 0; run.update(dt, { ix, iy, push });
      for (const q of G.springs) { q.age += dt; if (falling && S.mode === "way" && S.way === q.way && Math.abs(S.s - q.s) < 0.38) { run.launch(null, 8); q.age += 6; say("bounce"); } } G.springs = G.springs.filter((q) => q.age < 30);
      for (const n of [...G.nuts]) { n.age += dt; const old = n.age > n.life; if (!old && Math.hypot(S.x - n.x, S.y + 0.12 - clamp(S.y + 0.12, n.y, n.base + 0.16)) > CATCH) continue; G.nuts.splice(G.nuts.indexOf(n), 1); if (old) continue; G.carry.push(n.kind); say("nut", { kind: n.kind, n: G.carry.length, x: n.x, y: n.y }); }
      if (G.nuts.filter((n) => n.kind === "acorn").length < NUTS && rand() < dt * 0.6) nut();
      if ((G.gold -= dt) < 0) { G.gold = 55 + rand() * 50; const w = limbs.filter((q) => !q.end), k = w[Math.floor(rand() * w.length)], n = nut("gold", k, k.len - 0.12); say("gold", { x: n.x, y: n.y }); }
      if (G.carry.length && S.way === bough && S.mode === "way" && Math.abs(S.x - HOLE.x) < 0.5) { const n = G.carry.length, pts = load(n, G.carry.reduce((q, k) => q + ({ gold: 9, fruit: 4, sun: 2 }[k] ?? 0), 0)); G.carry = []; G.stored += n; add(pts); say("store", { n, pts, x: HOLE.x, y: HOLE.y }); }
      if ((G.bug -= dt) < 0) { G.bug = 45 + rand() * 40; if (!G.bugs.length) beetle(); }
      for (const b of [...G.bugs]) {
        b.age += dt; b.s += b.v * dt; if (b.s > b.way.len - 0.15 || b.s < 0.3) { b.v *= -1; b.s = clamp(b.s, 0.3, b.way.len - 0.15); } const q = pointOn(b.way, b.s, p); b.x = q.x; b.y = q.y; b.face = Math.sign(b.v) * b.way.side; b.slope = Math.atan2(q.ty * b.way.side * b.face, Math.abs(q.tx));
        const dx = S.x - q.x, dy = S.y - q.y; if (Math.abs(dx) > 0.26 || dy < -0.12 || dy > 0.3 || G.safe) continue; if (falling) { G.bugs.splice(G.bugs.indexOf(b), 1); run.launch(null, 5.8); add(5); say("beetle.off", { x: q.x, y: q.y, pts: 5 }); } else { G.safe = 1.4; run.launch(Math.sign(dx || 1) * 2.4, 3.4); const lost = G.carry.pop(); say("ouch", { lost }); }
      }
      return G;
    },
  };
}
