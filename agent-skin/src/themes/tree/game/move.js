// How the squirrel moves on curves, and nothing else: no picture, no three.js. Grown out of ../run.js of the first version.
// Kind rules: a jump still counts just after the edge (GRACE) and just before the landing (EARLY), a short press is a short jump,
// limbs reach out a little at their ends (REACH), the trunk always catches, and every fall ends on a lower limb or on the bough.
const GRACE = 0.12, EARLY = 0.15, RUN = 3.5, CLIMB = 2.9, JUMP = 6.3, FALL = 16, REACH = 0.24, JOIN = 0.12, STEP = 1 / 120, TOP = 3.98; // no feet higher than TOP: the picture ends at 4.5
export const FEEL = { GRACE, EARLY, RUN, CLIMB, JUMP, FALL, REACH };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Curves become ways that know their length and what they grow from. `up`: where a way begins on another one. `end`: where its far end runs into another one. */
export function createWays(curves) {
  const ways = curves.map((c, id) => { const at = [0]; for (let i = 1; i < c.pts.length; i++) at.push(at[i - 1] + Math.hypot(c.pts[i].x - c.pts[i - 1].x, c.pts[i].y - c.pts[i - 1].y)); return { ...c, id, at, len: at.at(-1), side: Math.sign(c.pts.at(-1).x - c.pts[0].x) || 1, kids: [], up: null, end: null }; });
  const nearest = (a, skip) => { let best = null, near = JOIN; for (const o of ways) if (!skip(o)) for (let i = 0; i < o.pts.length - 1; i++) { const p = o.pts[i], q = o.pts[i + 1], dx = q.x - p.x, dy = q.y - p.y, t = clamp(((a.x - p.x) * dx + (a.y - p.y) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(a.x - p.x - dx * t, a.y - p.y - dy * t); if (d < near - 1e-6) { near = d; best = { way: o, s: o.at[i] + t * (o.at[i + 1] - o.at[i]) }; } } return best; };
  for (const w of ways) { w.up = nearest(w.pts[0], (o) => o === w || o.up?.way === w); if (w.up) w.up.way.kids.push({ way: w, s: w.up.s }); }
  for (const w of ways) w.end = nearest(w.pts.at(-1), (o) => o === w || w.kids.some((k) => k.way === o && k.s > w.len - JOIN)) ?? (w.kids.filter((k) => k.s > w.len - JOIN).map((k) => ({ way: k.way, s: 0 }))[0] ?? null);
  return ways;
}
export function pointOn(w, s, out = {}) {
  const x = clamp(s, 0, w.len); let i = 0; while (i < w.at.length - 2 && w.at[i + 1] < x) i++; const a = w.pts[i], b = w.pts[i + 1], l = w.at[i + 1] - w.at[i] || 1, t = (x - w.at[i]) / l;
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.r = a.r + (b.r - a.r) * t; out.tx = (b.x - a.x) / l; out.ty = (b.y - a.y) / l; return out;
}

export function createRunner({ ways, left = -1e9, say = () => {} }) {
  const trunk = ways.find((w) => w.climb), low = ways[0], P = {}, S = { mode: "way", way: low, s: 0, v: 0, x: 0, y: 0, vx: 0, vy: 0, face: -1, slope: 0, land: 0, from: null }, stats = { jumps: 0, landed: 0 };
  let grace = 0, early = 0, held = false, skip = null, skipT = 0, stepT = 0, wasDown = false;
  const edge = (y) => { let i = 0; const p = trunk.pts; while (i < p.length - 2 && p[i + 1].y < y) i++; return p[i].x + ((p[i + 1].x - p[i].x) * (y - p[i].y)) / (p[i + 1].y - p[i].y); };
  const toWay = (w, s, v = 0) => { S.mode = "way"; S.way = w; S.s = clamp(s, 0, w.len); S.v = v; grace = GRACE; }, fly = () => { S.mode = "air"; grace = 0; };
  // High up a jump becomes flatter, so that its highest point is still in the picture: a real arc, not a ceiling.
  const flat = (v) => Math.min(v, Math.sqrt(2 * FALL * 0.8 * Math.max(0.05, TOP - S.y)));
  const leap = () => {
    S.from = S.way; if (S.mode === "way") { const t = pointOn(S.way, S.s, P); if (S.way.climb) { S.face = -1; S.vx = -3.3; S.vy = JUMP * 0.86; } else { S.vx = S.v * t.tx; S.vy = JUMP + clamp(S.v * t.ty * 0.4, -0.8, 1); } skip = S.way; skipT = 0.18; } else S.vy = JUMP;
    if (!held) S.vy *= 0.66; S.vy = flat(S.vy); fly(); early = 0; stats.jumps++; say("jump");
  };
  // The limb below: a little is added at its open end, so that a jump that was almost right is right.
  const under = (x, was, now) => { let hit = null; for (const w of ways) { if (w.climb || (w === skip && skipT > 0)) continue; for (let i = 0; i < w.pts.length - 1; i++) { const a = w.pts[i], b = w.pts[i + 1], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), slack = i === w.pts.length - 2 && !w.end ? REACH : 0.02; if (x < x0 - slack || x > x1 + slack || Math.abs(b.y - a.y) > 2.4 * Math.max(0.01, x1 - x0)) continue; const u = clamp((x - a.x) / (b.x - a.x || 1e-4)), y = a.y + (b.y - a.y) * u; if (was >= y - 0.1 && now <= y + 0.04 && (!hit || y > hit.y)) hit = { w, s: w.at[i] + u * (w.at[i + 1] - w.at[i]), y }; } } return hit; };
  // Where a way meets another one, the keys that are held decide the direction on the new one.
  const enter = (link, ix, iy, v) => { const q = pointOn(link.way, link.s, {}), along = link.way.climb ? iy || (Math.abs(q.tx) > 0.3 ? q.tx * ix : 0) : ix ? ix * link.way.side : q.ty * iy; toWay(link.way, link.s, Math.abs(along) > 0.1 ? Math.sign(along) * v : 0); };
  const onWay = (dt, ix, iy, push) => {
    const w = S.way, t = pointOn(w, S.s, P); let want = ix * w.side || (Math.abs(t.ty) > 0.3 ? Math.sign(t.ty) * iy : 0);
    if (w.climb) {
      want = iy; if (ix > 0 && !iy) want = Math.max(0, t.tx) > 0.25 ? 1 : 0;
      if (ix < 0 && !iy) { S.face = -1; const k = [{ way: low, s: 0 }, ...w.kids].sort((a, b) => Math.abs(a.s - S.s) - Math.abs(b.s - S.s))[0], d = k.s - S.s; if (Math.abs(d) < 0.12) { if (k.way === low) toWay(low, low.len - 0.02, -RUN * 0.6); else toWay(k.way, 0.02, RUN * 0.6); return; } want = Math.sign(d); }
    }
    S.v = damp(S.v, want * (w.climb ? CLIMB : RUN * (t.r < 0.06 ? 0.88 : 1) * (Math.abs(t.ty) > 0.75 ? 0.85 : 1)), want ? 12 : 18, dt); if (push && !w.climb && t.r < 0.08) S.v += push * w.side * 3 * dt;
    const was = S.s; S.s += S.v * dt; if (!w.climb && Math.abs(S.v) > 0.3) S.face = Math.sign(S.v) * w.side;
    // Up or down held at a fork takes the limb that goes there.
    if (iy && Math.abs(S.v) > 0.05) for (const k of w.kids) if ((was - k.s) * (S.s - k.s) <= 0) { const q = pointOn(k.way, 0.2, {}); if (w.climb ? ix < 0 : q.ty * iy > 0.25 && (!ix || q.tx * ix > -0.2)) return toWay(k.way, 0.03, Math.abs(S.v)); }
    if (S.s <= 0) { const v = Math.abs(S.v); S.s = 0; if (w.up && S.v < 0) return enter(w.up, ix, iy, v); S.v = Math.max(0, S.v); }
    else if (S.s >= w.len) { const v = Math.abs(S.v); S.s = w.len; if (w.end && S.v > 0) return enter(w.end, ix, iy, v); if (S.v > RUN * 0.6 && ix && !w.climb) { S.vx = S.v * t.tx; S.vy = 3.4; S.from = w; S.mode = "air"; grace = GRACE; skip = w; skipT = 0.2; } else S.v = Math.min(0, S.v); }
  };
  const inAir = (dt, ix, iy, push) => {
    S.vx = damp(S.vx, ix * RUN * 1.05, ix ? 5.5 : 1.2, dt) + push * 4.5 * dt; const was = S.y; S.vy = Math.max(-10, S.vy - FALL * (S.vy > 0 && held ? 0.8 : S.vy < 0 ? 1.08 : 1) * dt); S.x += S.vx * dt; S.y += S.vy * dt; if (ix) S.face = ix; if (S.y > low.pts[0].y + 0.4 && S.x < left) { S.x = left; S.vx = Math.max(0, S.vx); } S.x = clamp(S.x, -7.7, 7.7); if (S.y > TOP) { S.y = TOP; S.vy = Math.min(0, S.vy); }
    if (S.vy <= 0) { const hit = under(S.x, was, S.y); if (hit) { S.land = clamp(-S.vy / 8, 0.15); toWay(hit.w, hit.s, S.vx * hit.w.side); stats.landed++; return say("land", { way: hit.w, from: S.from }); } }
    if (!(skip === trunk && skipT > 0) && S.y > trunk.pts[0].y && S.x > edge(S.y) - 0.3 && (ix > 0 || iy > 0 || S.x > edge(S.y))) { let s = 0, near = 9; for (let q = 0; q <= trunk.len; q += 0.05) { const p = pointOn(trunk, q, P), d = Math.hypot(p.x - S.x, p.y - S.y); if (d < near) { near = d; s = q; } } S.land = 0.3; toWay(trunk, s, 0); return say("land", { way: trunk, from: S.from }); }
    if (S.y < low.pts[3].y - 0.6) { S.y = low.pts[3].y + 0.5; S.vy = 0; } // never lost, whatever happens
  };
  const step = (dt, ix, iy, push) => {
    early = Math.max(0, early - dt); skipT = Math.max(0, skipT - dt); S.land = damp(S.land, 0, 9, dt); if (S.mode === "air") grace = Math.max(0, grace - dt);
    // Down on a level place lets go of the limb.
    if (iy < 0 && !wasDown && S.mode === "way" && !S.way.climb && S.way !== low && !ix && Math.abs(pointOn(S.way, S.s, P).ty) < 0.5 && !S.way.kids.some((k) => Math.abs(k.s - S.s) < 0.25)) { skip = S.from = S.way; skipT = 0.25; S.vx = 0; S.vy = -1; fly(); } wasDown = iy < 0;
    if (S.mode === "way") { onWay(dt, ix, iy, push); if (S.mode === "way") { const p = pointOn(S.way, S.s, P), k = 1 - Math.exp(-28 * dt); S.x += (p.x - S.x) * k; S.y += (p.y - S.y) * k; S.slope = Math.atan2(p.ty * (S.way.climb ? 1 : S.way.side * S.face), S.way.climb ? p.tx : Math.abs(p.tx)); if (Math.abs(S.v) > 1 && (stepT -= dt) < 0) { stepT = 0.14; say("step"); } } } else inAir(dt, ix, iy, push);
    if (early > 0 && (S.mode !== "air" || grace > 0)) leap();
  };
  return {
    S, ways, stats, get still() { return S.mode === "way" && Math.abs(S.v) < 0.2; },
    /** A limb that begins here and goes up (1) or down (-1): take it, instead of a jump. */ fork(dir) { if (S.mode !== "way" || S.way.climb) return false; const k = S.way.kids.find((q) => Math.abs(q.s - S.s) < 0.34 && pointOn(q.way, 0.2, {}).ty * dir > 0.25); if (k) toWay(k.way, 0.04, RUN * 0.5); return !!k; },
    place(w, s) { toWay(w, s); const p = pointOn(w, s, P); S.x = p.x; S.y = p.y; }, jump() { early = EARLY; held = true; }, release() { held = false; if (S.mode === "air" && S.vy > 2.6) S.vy *= 0.52; }, launch(vx, vy) { if (vx !== null) S.vx = vx; S.vy = flat(vy); if (S.mode === "way") { S.from = skip = S.way; skipT = 0.06; } fly(); },
    /** A small hop on the spot. A jump pressed during it counts at once. */ hop(v = 3.6) { if (S.mode !== "way" || S.way.climb) return; this.launch(0, v); grace = 0.6; },
    /** Always in steps of the same length, so that a slow computer has the same jumps. */ update(dt, { ix = 0, iy = 0, push = 0 } = {}) { const all = Math.min(dt, 0.1), n = Math.max(1, Math.ceil(all / STEP - 1e-6)); for (let i = 0; i < n; i++) step(all / n, ix, iy, push); },
  };
}
