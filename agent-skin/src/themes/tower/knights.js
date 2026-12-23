// The knights are the subagents. One wakes for each, climbs off the board, walks the desk while it works, and goes home with what it found.
//   knights.sync(state.minions)   knights.nod(id)   knights.end(id, ok)   knights.of(id) -> where it stands   knights.at(index) -> the subagent
import * as THREE from "three";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turnTo = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt)), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const STEP = 0.024, PACE = 0.062, DESK = 0.8772; // metres for one step, metres a second
const GROUND = { x0: -0.33, x1: 0.47, z0: -1.335, z1: -1.185 }; // free desk between the book and the board, in our axes

export function createKnights({ study, say, still = false }) {
  const Q = new THREE.Quaternion(), Y = V(0, 1, 0), list = study.knights.map((k, i) => ({ k, i: i + 1, home: k.root.position.clone(), q: k.root.quaternion.clone(), head: k.head?.quaternion.clone(), face: 0, phase: 0, walk: 0, id: null, state: "home", to: V(), wait: 0, look: 0, lookTo: 0, flash: 0, bad: 0, name: "" })), away = new Map();
  const board = Math.min(...list.map((n) => n.home.y)); let idle = 0, tick = 0;
  const spot = (n) => { const lane = (n.i - 0.5) / list.length; n.to.set(THREE.MathUtils.lerp(GROUND.x0, GROUND.x1, Math.random()), 0, THREE.MathUtils.lerp(GROUND.z0, GROUND.z1, (lane + Math.random() * 0.25) % 1)); }; // each keeps to its own lane, more or less
  const wake = (n, id, name) => { Object.assign(n, { id, name, state: "out", wait: 0.35 + Math.random() * 0.3, flash: 1, bad: 0 }); spot(n); away.set(id, n); say("knight", { pan: n.home.x }); };
  return {
    sync(minions) { for (const [id, m] of minions) if (!away.has(id)) { const free = list.filter((n) => n.state === "home" || n.state === "back"); if (free.length) wake(free.find((n) => n.name === m.name) ?? free[0], id, m.name); else break; } for (const [id, n] of away) if (n.id === id && n.state === "out" && !minions.has(id) && typeof id !== "symbol") this.end(id, true); },
    end(id, ok = true) { const n = away.get(id); if (!n) return; away.delete(id); n.state = "back"; n.id = null; n.wait = 0.3; n.flash = 1; n.bad = ok ? 0 : 4; },
    nod(id) { const n = away.get(id); if (n) { n.flash = 1; n.lookTo = 0; } }, of(id) { const n = away.get(id); return n ? n.k.root.getWorldPosition(V()).add(V(0, 0.1, 0)) : null; }, at(i) { return list[i].id; }, get out() { return away.size; },
    home() { for (const n of list) { n.state = "home"; n.id = null; n.k.root.position.copy(n.home); n.k.root.quaternion.copy(n.q); n.face = n.walk = 0; study.set.stride(n.i, 0, 0); } away.clear(); },
    /** Nobody has asked for anything in a long time: two of them go for a walk and talk. */
    leisure(on) { if (on && !idle) { idle = 1; for (const [j, i] of [1, 4].entries()) { const n = list[i], id = Symbol("leisure"); if (n.state === "home") { wake(n, id, n.name); n.pair = j; n.to.set(0.13 + j * 0.055, 0, -1.26); } } } else if (!on && idle) { idle = 0; for (const n of list) if (typeof n.id === "symbol") { this.end(n.id); n.pair = undefined; } } },
    update(dt) {
      tick += dt;
      for (const n of list) {
        const p = n.k.root.position; n.flash = Math.max(0, n.flash - dt * 0.8); n.bad = Math.max(0, n.bad - dt); const awake = n.state !== "home"; n.k.eyes = damp(n.k.eyes, (awake ? 1 : 0.18) + n.flash * 1.4, 4, dt); n.k.bad = n.bad > 0;
        let going = 0; if ((n.wait -= dt) < 0 && awake) {
          const goal = n.state === "back" ? n.home : n.to, dx = goal.x - p.x, dz = goal.z - p.z, far = Math.hypot(dx, dz), fast = PACE * (still ? 0.7 : 1);
          if (far > 0.004) { const way = Math.atan2(dx, dz); n.face = turnTo(n.face, way, 6, dt); const straight = Math.max(0, Math.cos(n.face - way)); going = straight; const s = Math.min(far, fast * dt * straight * smooth(0, 0.02, far + 0.006)); p.x += (dx / far) * s; p.z += (dz / far) * s; n.phase += s / STEP; }
          else if (n.state === "back") { n.face = turnTo(n.face, 0, 5, dt); if (Math.abs(Math.sin(n.face / 2)) < 0.01) { n.state = "home"; p.copy(n.home); } }
          else if (n.pair !== undefined) { n.face = turnTo(n.face, n.pair ? -Math.PI / 2 : Math.PI / 2, 4, dt); if (n.wait < -4 - n.pair) { n.wait = 0; n.lookTo = (Math.random() - 0.5) * 0.5; } }
          else { n.wait = 1.6 + Math.random() * 3.4; n.lookTo = (Math.random() - 0.5) * 1.3; spot(n); }
        }
        // the board is a little higher than the desk: one step down, one step up
        const on = smooth(-1.335, -1.36, p.z); p.y = damp(p.y, n.state === "home" ? n.home.y : THREE.MathUtils.lerp(DESK + (n.home.y - board), n.home.y, on), 14, dt); n.walk = damp(n.walk, going, 9, dt); study.set.stride(n.i, n.phase, n.walk); if (awake || n.face) n.k.root.quaternion.copy(n.q).premultiply(Q.setFromAxisAngle(Y, n.face)); if (awake && Math.floor(n.phase) !== n.foot && n.walk > 0.5) { n.foot = Math.floor(n.phase); if (n.foot % 2) say("step", { pan: p.x * 1.6 }); }
        if (n.k.head) { n.look = damp(n.look, going > 0.3 || !awake ? 0 : n.lookTo, 4, dt); n.k.head.quaternion.copy(n.head).multiply(Q.setFromAxisAngle(Y, n.look)); }
      }
    },
  };
}
