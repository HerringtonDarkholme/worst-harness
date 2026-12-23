// The subagents' cars. Each comes in, holds a place around us while it works, changes it now and then, and goes, every time in another way.
import { createHazard } from "./hazard.js";
import { COLORS, strike } from "./plates.js";
import { deck } from "./traffic.js";

// Places to drive in, [x across the road, z ahead]. The words stand on the left: nobody rests there while there is room on the right. From the seat none of the first three hides the plate of another.
const PLACES = [[3.6, -9.4], [7.2, -12.6], [3.6, -22.5], [7.2, -21], [3.6, -30], [7.2, -29], [0, -31], [3.6, -33], [-3.6, -17], [-3.6, -25], [0, -40], [7.2, -37], [-3.6, -34]];
const FREE = 3, CLOSE = 5, MOST = 10; // the first places are near enough to read a name; so many cars at once, the others wait their turn
const styles = new Map(); // the lettering of a plate is dealt once and stays with its subagent, also when the theme changes and comes back

export function createCrew({ out, traffic, ramp, calm = 1, tick }) {
  const cars = new Map(), later = new Map(), worn = new Map(); let pointed = null; const came = deck(["left", "right", "inside", "ahead", "ramp"]), went = deck(["ahead", "mirror", "exit", "sprint"]), hazard = createHazard({ calm, tick });
  // By chance, but not the one of a neighbour if that can be helped: the nearer a car is, the more its style counts against it.
  const styleOf = (id, c) => { if (!styles.has(id)) { const cost = [0, 1, 2].map((s) => [...cars].reduce((n, [k, o]) => (o !== c && styles.get(k) === s ? n + 1 / (0.2 + Math.hypot((o.toX - c.toX) / 3.6, (o.toZ - c.toZ) / 9)) : n), Math.random() * 0.12)); styles.set(id, cost.indexOf(Math.min(...cost))); if (styles.size > 300) styles.delete(styles.keys().next().value); } return styles.get(id); };
  const settle = (c, ok) => { const few = new Set([...cars.values(), c]).size <= FREE ? PLACES.slice(0, FREE) : [], first = (f) => few.find(([x, z]) => f(x, z) && !traffic.taken(c, x, z)) /* the nearest that is free */, near = PLACES.slice(0, Math.max(CLOSE, cars.size + 2)), at = (ok && first(ok)) ?? first(() => true) ?? traffic.spot(c, near, ok) ?? traffic.spot(c, near) ?? traffic.spot(c, PLACES); if (at) { [c.toX, c.toZ] = at; } c.next = 9 + Math.random() * 14; return !!at; };
  const gone = (id, c) => { hazard.drop(id); styles.delete(id); traffic.leave(c); cars.delete(id); };
  const crew = {
    cars,
    /** The colour of a subagent: the same on its car, on the screen in the dash and over its conversation, as long as it is known. */
    color(id) { if (!worn.has(id)) { const used = [...cars.keys(), ...later.keys()].map((k) => worn.get(k)); worn.set(id, COLORS.find((c) => !used.includes(c)) ?? COLORS[worn.size % COLORS.length]); } return worn.get(id); },
    /** The pointer or the keyboard is on this one: it keeps its lane and answers with its hazard lights. */
    point(id) { pointed = id; hazard.point(id); }, get hazard() { return hazard; },
    join(e, name = e.name) {
      if (cars.has(e.id)) return; const color = crew.color(e.id); if (cars.size >= MOST) return void later.set(e.id, [e, name]); const c = out.car(""); c.title = name; c.crew = true; c.shine = 0; c.lit = -1; c.dull = 1; let way = e.replay || calm < 1 ? "here" : came(); /* with reduced motion it is simply there */ if (way === "ramp" && !ramp.free) way = "ahead";
      const from = { left: [-3.6, 48], right: [7.2, 44], inside: [3.6, 52], ahead: [3.6, -150], ramp: [21, -44], here: [3.6, -20] }[way]; traffic.join(c, { x: from[0], z: from[1], rank: 1, kz: way === "ahead" ? 0.75 : 1, crew: true, off: way === "ramp" });
      const side = { left: (x) => x < 1, right: (x) => x > 5, inside: (x) => x === 3.6, ramp: (x) => x > 5 }[way]; settle(c, side); cars.set(e.id, c); c.wait = 0; if (way === "here") { c.x = c.toX; c.z = c.toZ; } c.badge.set(name, color, styleOf(e.id, c)); if (e.replay || calm < 1) c.lit = 9;
      if (way === "ramp") { const [x, z] = [c.toX, c.toZ]; c.toX = c.lane = 21; c.toZ = c.z = -30; ramp.open(c.z, () => { if (c.way) return; crew.clear([7.2], -14, -46, c); c.merging = true; c.toX = 7.2; c.sway = 8.5; c.kx = 2.2; }, () => { if (c.way) return; c.sway = 5; c.kx = 1.5; c.toX = x; c.toZ = z; }); }
    },
    leave(id, ok = true, silent = false) {
      later.delete(id); const c = cars.get(id); if (!c || c.way) return; c.ok = ok; if (silent) { gone(id, c); return; } c.way = ok ? went() : "fade"; if (!ok) c.badge.set(c.title, c.badge.color, c.badge.style, Math.floor(c.title.length / 2)); /* one letter goes out */ if (c.off) { gone(id, c); return; } /* it never came up the slip road */ if (c.way === "exit" && !ramp.free) c.way = "sprint"; c.kz = 0.7; c.age = 0;
      if (c.way === "ahead" || c.way === "sprint") { c.toZ = -230; c.top = c.way === "sprint" ? 46 : 28; } if (c.way === "mirror" || c.way === "fade") { c.toZ = 85; c.top = c.way === "fade" ? 11 : 17; if (c.x > -1.8 && c.x < 1.8) c.toX = 3.6; }
      if (c.way === "exit") { c.toX = 7.2; c.toZ = Math.min(c.z, -19); ramp.open(c.toZ, () => { if (c.x < 5.4) { c.way = "sprint"; c.toZ = -230; c.top = 46; return; } c.off = true; c.toX = 21; c.sway = 8.5; c.kx = 1.9; }, () => { if (c.off) { c.toZ = 90; c.top = 20; } }); }
    },
    blink(id) { const c = cars.get(id); if (c) c.wink = 0.9; },
    // Everybody out of these lanes, near us, for a moment.
    clear(lanes, z0, z1, not) { for (const c of cars.values()) if (c !== not && !c.way && !c.off && lanes.some((x) => Math.abs(c.toX - x) < 1.8) && c.toZ < z0 && c.toZ > z1) settle(c, (x, z) => !lanes.includes(x) || z < z1); },
    reset() { for (const c of cars.values()) traffic.leave(c); cars.clear(); later.clear(); worn.clear(); pointed = null; hazard.reset(); },
    update(dt, { read, waiting, power = 1, asks = null }) {
      hazard.update(dt);
      if (later.size && cars.size < MOST) { const [id, [e, name]] = later.entries().next().value; later.delete(id); crew.join(e, name); }
      for (const [id, c] of cars) {
        { const on = pointed === id && !c.way; c.shine += ((on ? 1 : 0) - c.shine) * (1 - Math.exp(-9 * dt)); const dim = c.way ? Math.max(0.25, 1 - c.age * 0.35) : 1; /* the name goes down as it leaves */ if (c.lit >= 0 || (c.z < -5 && c.z > -48)) c.lit = Math.max(0, c.lit) + dt; /* the tubes strike once, where we can see it, and are steady from then on */ c.dull += ((asks === id ? 0.62 : 1) * (c.behind ? 0.2 : 1) - c.dull) * (1 - Math.exp(-3 * dt)); c.badge.light(strike(c.lit) * (0.92 + c.shine * 0.35) * c.dull * dim * power); c.amber.set(hazard.id === id ? hazard.glow : 0); for (const m of c.house) { m.emissive.set(c.shine > 0.02 ? c.badge.color : 0xff0402); if (c.shine > 0.02) m.emissiveIntensity = c.shine * 1.6; } }
        c.wink = Math.max(0, (c.wink ?? 0) - dt); c.flare = c.wink > 0 && Math.floor(c.wink * 6.6) % 2 === 0 ? 1 : c.way === "fade" && Math.floor(c.age * 3) % 2 ? 0.8 : 0;
        if (c.way) { c.age += dt; if (c.way === "mirror") c.lamps.power(c.z > 7 && c.z < 60 && Math.floor(c.age * 5) % 3 !== 1 ? 2.6 : 0.9); if (c.z > 80 || c.z < -190 || (c.off && c.age > 9)) { gone(id, c); } continue; }
        if (c.off || waiting || read > 0.6 || pointed === id) continue; if ((c.next -= dt) < 0 || c.held > 2.5) { settle(c, cars.size > 1 && cars.size <= FREE ? null : (x) => Math.abs(x - c.toX) > 1); /* two or three close up when a nearer place is free, and else stay: every change hides a name for a while */ c.held = 0; }
      }
    },
  };
  return crew;
}
