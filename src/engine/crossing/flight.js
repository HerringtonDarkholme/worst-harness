// How petals and leaves fly: the wind pushes against their flat side, they glide along it, roll over now slower and now quicker, and come in groups with gaps between them.
//   const air = createFlight({ all, groups, way, aspect })     air.fly(t, dt, blow, open)     air.shade(sun)     air.pack(flock)
// One of `all`: { kind: 0 far, 1 middle, 2 near; group, off, p, v, q, w, size, tile, bend, light, drag, axis, rate, phase, late: when it comes in, or `held` while it is not in the air yet (not seen either, unless it `hangs`) }
import { EYE as D } from "./sheets.js";

export function createFlight({ all, groups, way, aspect, rand, fall = 0.05, back = 1 }) {
  const side = [-way[1], way[0]], reach = (Math.abs(way[0]) * aspect + Math.abs(way[1])) / 2, order = all.map((_, i) => i), middle = all.filter((b) => b.kind === 1); let turns = 0;
  // where it enters: with its group, upwind of the picture
  const enter = (b, late) => { const g = groups[b.group], wide = (D - b.p[2]) / D, from = (reach + 0.10) * wide + b.size + late * wide, over = (g.over + b.off[1]) * wide; b.p[0] = -way[0] * from + side[0] * over; b.p[1] = -way[1] * from + side[1] * over; };
  for (const b of all) if (!b.held) enter(b, b.late);
  return {
    enter,
    fly(t, dt, blow, open) { for (const b of all) {
      if (b.held || b.gone) continue; const g = groups[b.group], [x, y, z, w] = b.q, n = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)], a = t * 1.7 + g.phase, s = b.phase + t * 2.3, V = blow * b.drag;
      const air = [way[0] * V + 0.16 * Math.sin(a + b.p[1] * 3.1) + 0.05 * Math.sin(s * 1.7), way[1] * V + 0.20 * Math.sin(a * 1.13 + b.p[0] * 2.7 + 1) + 0.06 * Math.cos(s * 1.3) - fall, 0.12 * Math.sin(a * 0.8 + b.phase) * (b.kind === 1 ? 1 : 0.4)], r = air.map((q, i) => q - b.v[i]), push = r[0] * n[0] + r[1] * n[1] + r[2] * n[2];
      for (let i = 0; i < 3; i++) { b.v[i] += (n[i] * push * 5 + r[i] * 2.6) * dt; b.p[i] += b.v[i] * dt; } if (b.kind === 1) b.p[2] = Math.min(0.42, Math.max(-0.4, b.p[2]));
      // it rolls over its own axis, now slower and now quicker, and the air rocks it
      const roll = b.rate * (0.75 + 0.55 * Math.sin(s * 0.9)) * (0.6 + 0.35 * blow), W = [b.axis[0] * roll + 0.9 * Math.sin(s * 1.9), b.axis[1] * roll + 0.9 * Math.cos(s * 1.6), b.axis[2] * roll + (n[0] * r[1] - n[1] * r[0]) * 2]; for (let i = 0; i < 3; i++) b.w[i] += (W[i] - b.w[i]) * (1 - Math.exp(-dt * 6)); const [p, q, o] = b.w.map((v) => v * dt / 2), k = [x + p * w + q * z - o * y, y + q * w + o * x - p * z, z + o * w + p * y - q * x, w - p * x - q * y - o * z], l = Math.hypot(...k); b.q = k.map((v) => v / l);
      const f = D / (D - b.p[2]), far = (b.p[0] * way[0] + b.p[1] * way[1]) * f; if (open && far > reach + 0.12 + b.size * f) { if (b.kind !== 1 || b.phase / 6.3 < back) enter(b, 0.05 + rand() * 0.35); else b.gone = true; }
    } },
    /** One that stands between another and the sun takes a little of its light. Every second picture is enough. */
    shade(S) { if (turns++ % 2) return; const near = middle.filter((b) => !b.held && !b.gone); for (const a of near) { const l = Math.hypot(S[0] - a.p[0], S[1] - a.p[1], S[2]), to = [(S[0] - a.p[0]) / l, (S[1] - a.p[1]) / l, S[2] / l]; let light = 1; for (const b of near) { if (b === a) continue; const d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], along = d[0] * to[0] + d[1] * to[1] + d[2] * to[2]; if (along < 0.01 || along > 0.35) continue; const off = (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - along * along) / (b.size * b.size); if (off < 4) light *= 1 - 0.55 * Math.exp(-off * 1.4) * (1 - along / 0.35); } a.light = Math.max(0.42, light); } },
    pack(flock) { order.sort((a, b) => all[a].p[2] - all[b].p[2]); order.forEach((k, i) => { const b = all[k], f = D / (D - b.p[2]); flock.data.set([...b.p, b.gone || (b.held && !b.hangs) ? 0 : b.size, ...b.q, b.v[0] * f, b.v[1] * f, b.tile, b.phase / 6.3, ...b.bend, b.kind === 0 ? Math.min(1, -b.p[2] / 1.5) : 0, b.light, ...(b.more ?? [0, 0, 0, 0])], i * 20); }); flock.write(); },
  };
}
