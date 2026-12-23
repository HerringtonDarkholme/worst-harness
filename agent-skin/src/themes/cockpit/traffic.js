// Everyone on our side of the road: who is where, who may go where, and how a car gets there without touching anyone.
// Positions are relative to our own seat along the road (+z is behind us) and absolute across it. We are in the list too.
import * as THREE from "three";

export const LANES = [-3.6, 0, 3.6, 7.2];
const { clamp } = THREE.MathUtils, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), SPRAY = ["#1c1a1a", "#2a2422", "#141416"], RED = ["#5a0c06", "#2a0a08"];

// Deals the list in random order; the same entry never comes twice in a row.
export const deck = (list) => { let left = [], last; return () => { if (!left.length) { left = [...list].sort(() => Math.random() - 0.5); if (left.length > 1 && left.at(-1) === last) left.reverse(); } return (last = left.pop()); }; };

export function createTraffic(out) {
  const me = { x: 0, z: 0, vx: 0, vz: 0, toX: 0, toZ: 0, kx: 1.9, w: 2, l: 4.9, yaw: 0, lean: 0, rank: 9, me: true }, all = new Set([me]);
  const wide = (a, b) => (a.w + b.w) / 2 + 0.3, long = (a, b) => (a.l + b.l) / 2 + 1.5;
  const here = (o) => !o.off || o.x < 11, others = (b) => [...all].filter((o) => o !== b && here(o)); // a car on the slip road is in nobody's way until it comes over
  // Is someone there now, or on the way there?
  const taken = (b, x, z) => others(b).some((o) => (Math.abs(o.x - x) < wide(b, o) && Math.abs(o.z - z) < long(b, o)) || (!o.me && Math.abs(o.toX - x) < wide(b, o) && Math.abs(o.toZ - z) < long(b, o)));
  const open = (b, x, z0, z1) => !others(b).some((o) => Math.abs(o.x - x) < wide(b, o) && o.z + long(b, o) > z0 && o.z - long(b, o) < z1);

  // The lane to be in on the way to toX, toZ: the wanted one if nobody is in between, else the nearest that is clear.
  const route = (b) => { if (b.off || b.rank === 3 || Math.abs(b.toZ - b.z) < 3) return b.toX; const z0 = Math.min(b.z, b.toZ) - 1, z1 = Math.max(b.z, b.toZ) + 1; if (open(b, b.toX, z0, z1)) return b.toX; return LANES.filter((x) => open(b, x, z0, z1)).sort((p, q) => Math.abs(p - b.x) - Math.abs(q - b.x))[0] ?? b.x; };

  const drive = (b, dt, speed) => {
    if (b.off && b.merging && b.x < 8.9) b.off = b.merging = false; // it has come over from the slip road
    if ((b.think = (b.think ?? 0) - dt) < 0) { b.think = 0.2; b.lane = route(b); } let gx = b.lane, gz = b.toZ, held = false;
    if (!b.off) for (const o of all) { if (o === b || !here(o)) continue; const W = wide(b, o), L = long(b, o), dx = b.x - o.x, dz = b.z - o.z, beside = Math.abs(dx) >= W, clear = Math.abs(dz) >= L;
      if (beside && clear) { const nx = dx + (b.vx - o.vx) * 0.6, nz = dz + (b.vz - o.vz) * 0.6; if (Math.abs(nx) >= W || Math.abs(nz) >= L) continue; } // on course for the same place
      if (!beside || clear) { const was = gz; gz = dz > 0 ? Math.max(gz, o.z + L + 0.4) : Math.min(gz, o.z - L - 0.4); held ||= gz !== was && !o.me; } else { const was = gx; gx = dx > 0 ? Math.max(gx, o.x + W) : Math.min(gx, o.x - W); held ||= gx !== was; } }
    if (!b.off) gx = clamp(gx, -5.75 + b.w / 2 + 0.25, 9.4 - b.w / 2 - 0.2); b.held = held ? (b.held ?? 0) + dt : 0;
    const ax = b.kx * b.kx * (gx - b.x) - 2 * b.kx * b.vx, az = b.kz * b.kz * (gz - b.z) - 2 * b.kz * b.vz; b.vx = clamp(b.vx + ax * dt, -b.sway, b.sway); b.vz = clamp(b.vz + az * dt, -b.top, b.top); b.x += b.vx * dt; b.z += (b.vz + speed * b.still) * dt;
    // The last word: nobody ends up inside anybody.
    if (!b.off) for (const o of all) { if (o === b || !here(o) || (o.rank < b.rank && !o.off)) continue; const px = (b.w + o.w) / 2 + 0.12 - Math.abs(b.x - o.x), pz = (b.l + o.l) / 2 + 0.2 - Math.abs(b.z - o.z); if (px <= 0 || pz <= 0) continue; if (px < pz) { b.x += Math.sign(b.x - o.x || 1) * Math.min(px, 5 * dt); b.vx = o.vx; } else { b.z += Math.sign(b.z - o.z || 1) * Math.min(pz, 30 * dt); b.vz = o.vz; } }
    b.ax = damp(b.ax ?? 0, ax, 6, dt); b.az = damp(b.az ?? 0, az, 5, dt);
  };

  return {
    me, all, taken, near: (x, z0, z1) => others(me).some((o) => Math.abs(o.x - x) < o.w / 2 + 1.1 && o.z < z0 + o.l / 2 && o.z > z1 - o.l / 2),
    // A free place out of a list of [x, z], in a random order; `ok` can rule places out.
    spot(b, list, ok = null) { return [...list].sort(() => Math.random() - 0.5).find(([x, z]) => (!ok || ok(x, z)) && !taken(b, x, z)) ?? null; },
    // Puts a vehicle on the road. kx, kz: how eagerly it steers and closes a distance; sway, top: its limits; still: 1 while it stands on the road and we come to it.
    join(car, o) { const b = Object.assign(car, { vx: 0, vz: 0, toX: o.x, toZ: o.z, lane: o.x, kx: 1.5, kz: 1, sway: 5, top: 34, w: 1.98, l: 4.7, rank: 1, yaw: 0, slip: 0, lean: 0, dive: 0, still: 0, off: false, gone: false, stop: 0, think: 0, beat: Math.random() * 6 }, o); for (let i = 0; i < 8 && !b.off && taken(b, b.x, b.z); i++) b.z += b.z > 0 ? 9 : -9; all.add(b); return b; },
    leave(b) { b.gone = true; all.delete(b); b.remove?.(); },
    update(dt, { speed, now, tunnel, bend }) {
      const slow = Math.max(12, Math.abs(speed)); { const ax = me.kx * me.kx * (me.toX - me.x) - 2 * me.kx * me.vx; me.vx += ax * dt; me.x += me.vx * dt; me.yaw = damp(me.yaw, clamp(-me.vx / slow, -0.16, 0.16), 9, dt); me.lean = damp(me.lean, clamp(ax * 0.0016, -0.018, 0.018), 6, dt); }
      for (const b of [...all].sort((p, q) => q.rank - p.rank)) {
        if (b.me) continue; drive(b, dt, speed); const { g } = b, near = b.z > -60 && b.z < 30;
        b.yaw = damp(b.yaw, clamp(-b.vx / (b.still > 0.5 ? 99 : slow), -0.3, 0.3) + b.slip, 9, dt); g.position.set(b.x + out.bendAt(b.z), b.x > 10.5 ? -0.12 : 0, b.z); g.rotation.y = b.yaw + Math.atan(2 * bend * b.z);
        b.lean = damp(b.lean, clamp(b.ax * 0.005 + b.slip * 0.1, -0.045, 0.045), 7, dt); b.dive = damp(b.dive, clamp(b.az * 0.0022, -0.03, 0.03), 7, dt); b.body.rotation.z = b.lean + (b.roll ?? 0); b.body.rotation.x = -b.dive; b.body.position.y = Math.sin(now * 12 + b.beat) * 0.006 * Math.min(1, speed / 20);
        for (const w of b.wheels) w.rotation.x -= (speed * (1 - b.still) - b.vz) * dt * 2.7;
        b.stop = damp(b.stop, clamp(b.az * 0.05 - 0.15, 0, 1), 8, dt); b.brake?.(Math.max(b.stop, b.flare ?? 0));
        if (near && !tunnel && speed > 8 && b.still < 0.5 && Math.random() < 0.6) out.sparks.emit({ n: 1, pos: new THREE.Vector3(g.position.x, 0.25, b.z + b.l / 2 + 0.2), spread: b.w * 0.3, vel: new THREE.Vector3(0, 0.9, 5), speed: 1.1, colors: [...SPRAY, ...RED], life: 1.1, size: 1.5, drag: 0.7 });
      }
    },
  };
}
