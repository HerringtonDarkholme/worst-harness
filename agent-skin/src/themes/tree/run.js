// How the squirrel moves, and nothing else: no picture, no tree, no three.js. It runs on curves, so any tree, or a photograph with curves drawn over its limbs, can lie below it.
//   const ways = createWays(curves)     curves: [{ pts: [{ x, y, z, r }], climb }]     climb: a steep trunk that is gone up and down with the arrows
//   const run = createRunner({ ways, floor, low, bend, say })
//     floor(x)  height of the ground, or null: high up in a crown there is none, and who falls below `low` comes back on the branch they last stood on
//     bend(p)   moves a point with the wind (optional)          say(type)   step, jump, land, back
//   run.place(way, s)   run.jump()   run.release()   run.down()   run.launch(vx, vy)   run.update(dt, { ix, iy, push })
//   run.S     { mode: "way" | "air" | "ground", way, s, v, x, y, z, vx, vy, face, speed, slope, land }
// Kind rules: a jump still counts just after the edge (GRACE) and just before the landing (EARLY), a short press is a short jump, branches reach out a little at their ends.
const GRACE = 0.13, EARLY = 0.16, RUN = 4.3, JUMP = 6.5, FALL = 15.5, REACH = 0.28, JOIN = 0.3, STEP = 1 / 120;
export const FEEL = { GRACE, EARLY, RUN, JUMP, FALL, REACH };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), same = (p) => p;

/** Curves become ways that know their length and where they fork. A curve that begins on another one (or as near as JOIN) is its side branch. */
export function createWays(curves) {
  const ways = curves.filter((c) => c.pts.length > 1).map((c, id) => { const at = [0]; for (let i = 1; i < c.pts.length; i++) at.push(at[i - 1] + Math.hypot(c.pts[i].x - c.pts[i - 1].x, c.pts[i].y - c.pts[i - 1].y, (c.pts[i].z ?? 0) - (c.pts[i - 1].z ?? 0))); return { id, path: c.path ?? "", climb: !!c.climb, pts: c.pts.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0, r: p.r ?? 0.06 })), at, len: at.at(-1), kids: [], up: null }; });
  for (const w of ways) {
    if (w.climb) continue; const a = w.pts[0]; let best = null, near = JOIN;
    for (const o of ways) { if (o === w || o.up?.way === w) continue; for (let i = 0; i < o.pts.length - 1; i++) { const p = o.pts[i], q = o.pts[i + 1], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, t = clamp(((a.x - p.x) * dx + (a.y - p.y) * dy + (a.z - p.z) * dz) / (dx * dx + dy * dy + dz * dz || 1)), d = Math.hypot(a.x - p.x - dx * t, a.y - p.y - dy * t, a.z - p.z - dz * t); if (d < near) { near = d; best = { way: o, s: o.at[i] + t * (o.at[i + 1] - o.at[i]) }; } } }
    if (best) { w.up = best; best.way.kids.push({ way: w, s: best.s }); }
  }
  return ways;
}

export function createRunner({ ways, floor = null, low = -1, wide = [-1e9, 1e9], ground = 0, bend = same, say = () => {} }) {
  const S = { mode: "way", way: ways[0], s: 0, v: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, face: 1, speed: 0, slope: 0, land: 0 }, stats = { jumps: 0, landed: 0, falls: 0, backs: 0 }, tmp = {}, P = {}; let grace = 0, early = 0, held = false, skip = null, skipT = 0, stepT = 0, safe = { way: ways[0], s: 0 }, rest = 0;
  const at = (w, s, out = {}) => {
    const x = clamp(s, 0, w.len); let i = 0; while (i < w.at.length - 2 && w.at[i + 1] < x) i++; const a = w.pts[i], b = w.pts[i + 1], t = (x - w.at[i]) / Math.max(1e-4, w.at[i + 1] - w.at[i]), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; tmp.x = a.x + dx * t; tmp.y = a.y + dy * t; tmp.z = a.z + (b.z - a.z) * t; const p = bend(tmp);
    const r = a.r + (b.r - a.r) * t; out.tx = dx / l; out.ty = dy / l; out.r = r; const up = w.climb ? 0 : r * 0.92; out.x = p.x - out.ty * Math.sign(out.tx || 1) * up; out.y = p.y + Math.abs(out.tx) * up; out.z = p.z + r * (w.climb ? 1.12 : 0.3); return out;
  };
  const toWay = (w, s, v = 0) => { S.mode = "way"; S.way = w; S.s = clamp(s, 0, w.len); S.v = v; grace = GRACE; }, fly = () => { S.mode = "air"; grace = 0; };
  const leap = () => { if (S.mode === "way") { const t = at(S.way, S.s, P), side = S.way.climb; S.vx = side ? S.face * 3.4 : S.v * t.tx; S.vy = JUMP + (side ? 0 : clamp(S.v * t.ty * 0.5, -1, 1.4)); skip = S.way; skipT = 0.16; } else S.vy = JUMP; if (!held) S.vy *= 0.62; fly(); early = 0; stats.jumps++; say("jump"); };
  // The branch under a point: a little is added at its open end, so that a jump that was almost right is right.
  const below = (x, was, now, falling) => { let hit = null, next = null; for (const w of ways) { if (w.climb || (w === skip && skipT > 0)) continue; for (let i = 0; i < w.pts.length - 1; i++) { const a = w.pts[i], b = w.pts[i + 1], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), slack = i === w.pts.length - 2 ? REACH : 0.03; if (x < x0 - slack || x > x1 + slack || Math.abs(b.y - a.y) > 2.6 * Math.max(0.01, x1 - x0)) continue; const u = clamp((x - a.x) / (b.x - a.x || 1e-4)), y = a.y + (b.y - a.y) * u + a.r + (b.r - a.r) * u; if (falling && was >= y - 0.12 && now <= y + 0.05 && (!hit || y > hit.y)) hit = { w, s: w.at[i] + u * (w.at[i + 1] - w.at[i]), y }; if (y < now + 0.3 && (!next || y > next.y)) next = { y, z: a.z + a.r * 0.3 }; } } return [hit, next]; };
  const onWay = (dt, ix, iy, push) => {
    const w = S.way, t = at(w, S.s, P), move = ix || iy; S.slope = Math.atan2(t.ty, t.tx); if (Math.abs(S.slope) > Math.PI / 2) S.slope -= Math.sign(S.slope) * Math.PI;
    let want = clamp(t.tx * ix * (Math.abs(t.tx) > 0.25 ? 1 / Math.max(0.6, Math.abs(t.tx)) : 1) + (Math.abs(t.ty) > 0.4 ? t.ty * iy * 1.15 : 0), -1, 1);
    if (w.climb) { want = iy * (Math.sign(t.ty) || 1); if (ix && !iy) { S.face = ix; const k = w.kids.filter((q) => at(q.way, 0.35, {}).tx * ix > 0.15).sort((a, b) => Math.abs(a.s - S.s) - Math.abs(b.s - S.s))[0]; if (k) { const d = k.s - S.s; if (Math.abs(d) < 0.16) return toWay(k.way, 0.02, RUN * 0.6); want = Math.sign(d); } } }
    S.v = damp(S.v, want * RUN * (t.r < 0.06 ? 0.86 : 1), want ? 11 : 17, dt); if (push && !w.climb && t.r < 0.09) S.v += push * Math.sign(t.tx) * 5 * dt; const was = S.s; S.s += S.v * dt; S.speed = S.v; if (Math.abs(S.v) > 0.3 && !w.climb) S.face = Math.sign(S.v * t.tx) || S.face;
    // At a fork the branch that fits the held keys best is taken.
    if (move && Math.abs(S.v) > 0.05) { const dir = Math.sign(S.v), fit = (q, d) => q.tx * d * ix + q.ty * d * iy * 1.1; let best = null, much = S.s >= w.len - 0.02 && dir > 0 ? -0.2 : fit(at(w, S.s + dir * 0.15, {}), dir) + 0.1; for (const k of w.kids) if ((was - k.s) * (S.s - k.s) <= 0) { const f = fit(at(k.way, 0.25, {}), 1); if (f > much) { much = f; best = k; } } if (best) return toWay(best.way, 0.03, Math.abs(S.v)); }
    if (S.s <= 0) { if (w.up) { if (S.v < 0) { const u = w.up, q = at(u.way, u.s, {}), f = u.way.climb ? iy : q.tx * ix + q.ty * iy; toWay(u.way, u.s, Math.abs(f) > 0.1 ? Math.sign(f) * Math.abs(S.v) : 0); } } else if (w.climb) { S.s = 0; if (floor && iy < 0) S.mode = "ground"; } else { S.s = 0; S.v = Math.max(0, S.v); } }
    // The thin end: at full speed there is a hop into the air by itself, walking there is a stop.
    else if (S.s >= w.len) { S.s = w.len; if (S.v > RUN * 0.7 && ix && !w.climb) { S.vx = S.v * t.tx; S.vy = 3.6 + Math.max(0, t.ty) * 1.5; S.mode = "air"; grace = GRACE; skip = w; skipT = 0.2; } else S.v = Math.min(0, S.v); }
    if (S.mode === "way" && S.way === w && !w.climb && S.s < w.len - 0.4) safe = { way: w, s: S.s };
  };
  const inAir = (dt, ix, iy, push) => {
    S.vx = damp(S.vx, ix * RUN * 1.04, ix ? 5.5 : 1.6, dt) + push * 5.5 * dt; const was = S.y; S.vy = Math.max(-11, S.vy - FALL * (S.vy > 0 && held ? 0.82 : S.vy < 0 ? 1.12 : 1) * dt); S.x = clamp(S.x + S.vx * dt, ...wide); S.y += S.vy * dt; if (ix) S.face = ix; S.speed = S.vx; const [hit, next] = below(S.x, was, S.y, S.vy <= 0); if (next) S.z = damp(S.z, next.z, 5, dt);
    if (hit) { const q = at(hit.w, hit.s, {}); S.land = clamp(-S.vy / 9); toWay(hit.w, hit.s, S.vx * (Math.abs(q.tx) > 0.2 ? Math.sign(q.tx) : 0) * Math.max(0.5, Math.abs(q.tx))); stats.landed++; return say("land"); }
    if (iy > 0) for (const w of ways) if (w.climb) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; if (S.y >= Math.min(a.y, b.y) && S.y <= Math.max(a.y, b.y) && Math.abs(S.x - b.x) < b.r + 0.18) return toWay(w, w.at[i], 2); }
    if (floor) { const y = floor(S.x); if (S.y <= y && S.vy < 0) { S.mode = "ground"; S.y = y; S.land = clamp(-S.vy / 9); stats.falls++; say("land"); } } else if (S.y < low) { stats.falls++; stats.backs++; const q = at(safe.way, safe.s, {}); S.x = q.x; S.y = q.y + 1.1; S.z = q.z; S.vx = S.vy = 0; skip = null; rest = 0.35; say("back"); }
  };
  const onGround = (dt, ix, iy) => { S.vx = damp(S.vx, ix * RUN, ix ? 11 : 16, dt); S.x = clamp(S.x + S.vx * dt, ...wide); S.z = damp(S.z, ground, 5, dt); S.y = floor(S.x); S.speed = S.vx; if (ix) S.face = ix; grace = GRACE; if (iy > 0) { const w = ways.find((q) => q.climb && Math.abs(q.pts[0].x - S.x) < 0.6); if (w) toWay(w, 0.1, 2.5); } };
  const step = (dt, ix, iy, push) => {
    early = Math.max(0, early - dt); skipT = Math.max(0, skipT - dt); S.land = damp(S.land, 0, 10, dt); if (rest > 0) { rest -= dt; return; } if (S.mode === "air") grace = Math.max(0, grace - dt); S.slope = S.mode === "way" ? S.slope : 0;
    if (S.mode === "way") { onWay(dt, ix, iy, push); if (S.mode === "way") { const p = at(S.way, S.s, P); S.x += (p.x - S.x) * (1 - Math.exp(-26 * dt)); S.y += (p.y - S.y) * (1 - Math.exp(-26 * dt)); S.z += (p.z - S.z) * (1 - Math.exp(-12 * dt)); if (Math.abs(S.v) > 1 && (stepT -= dt) < 0) { stepT = 0.13; say("step"); } } } else if (S.mode === "ground") onGround(dt, ix, iy); else inAir(dt, ix, iy, push);
    if (early > 0 && (S.mode !== "air" || grace > 0)) leap();
  };
  return {
    S, ways, stats, at, get climbing() { return S.mode === "way" && S.way.climb; }, get idle() { return S.mode === "way" && !S.way.climb && Math.abs(S.speed) < 0.2; },
    place(w, s) { toWay(w, s); const p = at(w, s, {}); S.x = p.x; S.y = p.y; S.z = p.z; safe = { way: w, s }; }, jump() { early = EARLY; held = true; }, release() { held = false; if (S.mode === "air" && S.vy > 2.4) S.vy *= 0.5; },
    down() { if (S.mode !== "way" || S.way.climb) return; skip = S.way; skipT = 0.3; S.vx = S.v * at(S.way, S.s, P).tx * 0.5; S.vy = -1; fly(); }, launch(vx, vy) { if (vx !== null) S.vx = vx; S.vy = vy; if (S.mode === "way") { skip = S.way; skipT = 0.05; } fly(); },
    /** Always in steps of the same length, so that a slow computer has the same jumps. */ update(dt, { ix = 0, iy = 0, push = 0 } = {}) { let left = Math.min(dt, 0.1); const n = Math.max(1, Math.ceil(left / STEP - 1e-6)); for (let i = 0; i < n; i++) step(left / n, ix, iy, push); },
  };
}
