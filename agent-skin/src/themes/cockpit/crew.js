// The subagents' cars. Each comes in, holds a place around us while it works, changes it now and then, and goes, every time in another way.
import { deck } from "./traffic.js";

// Places to drive in, [x across the road, z ahead]. The left ones stay low under the words.
const PLACES = [[3.6, -12.5], [3.6, -20], [3.6, -28.5], [7.2, -9.5], [7.2, -16], [7.2, -23.5], [7.2, -33], [-3.6, -9.5], [-3.6, -16.5], [-3.6, -25], [0, -35], [0, -44]];

export function createCrew({ out, traffic, ramp }) {
  const cars = new Map(), came = deck(["left", "right", "inside", "ahead", "ramp"]), went = deck(["ahead", "mirror", "exit", "sprint"]);
  const settle = (c, ok) => { const at = traffic.spot(c, PLACES, ok) ?? traffic.spot(c, PLACES); if (at) { [c.toX, c.toZ] = at; } c.next = 9 + Math.random() * 14; return !!at; };
  const crew = {
    cars,
    join(e) {
      if (cars.has(e.id)) return; const c = out.car(e.name); let way = e.replay ? "here" : came(); if (way === "ramp" && !ramp.free) way = "ahead";
      const from = { left: [-3.6, 48], right: [7.2, 44], inside: [3.6, 52], ahead: [3.6, -150], ramp: [21, -44], here: [3.6, -20] }[way]; traffic.join(c, { x: from[0], z: from[1], rank: 1, kz: way === "ahead" ? 0.75 : 1, crew: true, off: way === "ramp" });
      const side = { left: (x) => x < 1, right: (x) => x > 5, inside: (x) => x === 3.6, ramp: (x) => x > 5 }[way]; settle(c, side); cars.set(e.id, c); c.wait = 0; if (way === "here") { c.x = c.toX; c.z = c.toZ; }
      if (way === "ramp") { const [x, z] = [c.toX, c.toZ]; c.toX = c.lane = 21; c.toZ = c.z = -30; ramp.open(c.z, () => { if (c.way) return; crew.clear([7.2], -14, -46, c); c.merging = true; c.toX = 7.2; c.sway = 8.5; c.kx = 2.2; }, () => { if (c.way) return; c.sway = 5; c.kx = 1.5; c.toX = x; c.toZ = z; }); }
    },
    leave(id, ok = true, silent = false) {
      const c = cars.get(id); if (!c || c.way) return; if (silent) { traffic.leave(c); cars.delete(id); return; } c.way = ok ? went() : "fade"; if (c.off) { traffic.leave(c); cars.delete(id); return; } /* it never came up the slip road */ if (c.way === "exit" && !ramp.free) c.way = "sprint"; c.kz = 0.7; c.age = 0;
      if (c.way === "ahead" || c.way === "sprint") { c.toZ = -230; c.top = c.way === "sprint" ? 46 : 28; } if (c.way === "mirror" || c.way === "fade") { c.toZ = 85; c.top = c.way === "fade" ? 11 : 17; if (c.x > -1.8 && c.x < 1.8) c.toX = 3.6; }
      if (c.way === "exit") { c.toX = 7.2; c.toZ = Math.min(c.z, -19); ramp.open(c.toZ, () => { if (c.x < 5.4) { c.way = "sprint"; c.toZ = -230; c.top = 46; return; } c.off = true; c.toX = 21; c.sway = 8.5; c.kx = 1.9; }, () => { if (c.off) { c.toZ = 90; c.top = 20; } }); }
    },
    blink(id) { const c = cars.get(id); if (c) c.wink = 0.9; },
    // Everybody out of these lanes, near us, for a moment.
    clear(lanes, z0, z1, not) { for (const c of cars.values()) if (c !== not && !c.way && !c.off && lanes.some((x) => Math.abs(c.toX - x) < 1.8) && c.toZ < z0 && c.toZ > z1) settle(c, (x, z) => !lanes.includes(x) || z < z1); },
    reset() { for (const c of cars.values()) traffic.leave(c); cars.clear(); },
    update(dt, { read, waiting }) {
      for (const [id, c] of cars) {
        c.wink = Math.max(0, (c.wink ?? 0) - dt); c.flare = c.wink > 0 && Math.floor(c.wink * 6.6) % 2 === 0 ? 1 : c.way === "fade" && Math.floor(c.age * 3) % 2 ? 0.8 : 0;
        if (c.way) { c.age += dt; if (c.way === "mirror") c.lamps.power(c.z > 7 && c.z < 60 && Math.floor(c.age * 5) % 3 !== 1 ? 2.6 : 0.9); if (c.z > 80 || c.z < -190 || (c.off && c.age > 9)) { traffic.leave(c); cars.delete(id); } continue; }
        if (c.off || waiting || read > 0.6) continue; if ((c.next -= dt) < 0 || c.held > 2.5) { settle(c, (x) => Math.abs(x - c.toX) > 1); c.held = 0; }
      }
    },
  };
  return crew;
}
