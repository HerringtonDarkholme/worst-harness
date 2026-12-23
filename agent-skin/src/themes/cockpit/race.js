// The rival. Every task is a race with one: it comes from somewhere, leads us a dance while the agent works, and lets us closer as the task
// gets done. When the task succeeds we pass it. How hard that is depends on how much there was to do. If it fails, the rival drives away.
import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";
import { canvasTexture } from "./textures.js";
import { deck } from "./traffic.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const PAINTS = [0x565e69, 0x5c7806, 0x4a1a8c, 0x0a7470, 0xb8a98c], FLAME = ["#5a8cff", "#ffb050", "#ff7a20", "#fff0c8"]; // none of the subagents' colours
const SIDES = [-3.6, 3.6];

// What it does while the agent works. Each entry lasts its first number of seconds; r is the rival, gap how far ahead it should be now.
const MOVES = {
  lead: [5, (r, go) => go(r.x, r.gap)],
  weave: [5.4, (r, go) => { go(r.other(), r.gap); r.at(1.5, () => go(0, r.gap)); r.at(2.9, () => go(r.other(), r.gap + 2)); r.at(4.1, () => go(0, r.gap)); }],
  brake: [5, (r, go) => { r.kz = 1.5; go(r.x, Math.max(r.gap + 9, -9.6)); r.flare = 1; r.at(1.4, () => { r.flare = 0; r.pop(); r.kz = 1.1; go(r.x, r.gap - 5); }); }],
  block: [5, (r, go) => { go(0, Math.max(r.gap + 6, -10.5)); r.at(1.8, () => { r.wag = 1; }); r.at(4.2, () => { r.wag = 0; go(r.home(), r.gap); }); }],
  tease: [6, (r, go) => { const x = r.other(); go(x, -7.6); r.at(2.9, () => { r.pop(); r.kz = 1.3; go(x, r.gap); }); }],
  slide: [4.4, (r, go) => { r.slip = 0.3 * r.side(); go(r.other(), r.gap + 2); r.at(0.75, () => { r.slip = -0.2 * r.side(); }); r.at(1.3, () => { r.slip = 0; }); r.at(2.4, () => { r.pop(); go(r.home(), r.gap); }); }],
  sprint: [6.4, (r, go) => { r.pop(); r.kz = 1.25; go(r.x, r.gap - 13); r.at(3, () => { r.kz = 0.8; go(r.home(), r.gap); }); }],
};
// How we pass it. s is our side, -1 left or 1 right; each step is [seconds, what happens]. Ours: us(x), the rival's: it(x, z), and hold: a slower breath while we are level.
const PASSES = {
  slipstream: [[0, (d) => d.it(0, -9.2)], [0.9, (d) => d.us(3.45 * d.s)], [1.5, (d) => { d.push(1); d.it(0.75 * d.s, -5.1); }], [2.6, (d) => d.hold()], [3.05, (d) => { d.push(1.2); d.pass(); }], [4.3, (d) => d.us(0)]],
  feint: [[0, (d) => { d.it(0, -9.4); d.us(-1.5 * d.s); }], [0.7, (d) => d.it(-0.9 * d.s, -8.6)], [1.05, (d) => d.us(3.45 * d.s)], [1.8, (d) => { d.push(1.2); d.it(0.7 * d.s, -5); }], [2.7, (d) => d.hold()], [3, (d) => d.pass()], [4.2, (d) => d.us(0)]],
  latebrake: [[0, (d) => d.it(0, -8.8)], [0.7, (d) => { d.r.flare = 1; d.r.slip = 0.22 * d.s; d.us(3.4 * d.s); d.push(1); }], [1.35, (d) => { d.it(-1.0 * d.s, -4.9); d.r.slip = -0.1 * d.s; }], [1.9, (d) => { d.r.slip = 0; d.r.flare = 0; d.hold(); }], [2.3, (d) => { d.push(1.2); d.pass(); }], [3.6, (d) => d.us(0)]],
  photo: [[0, (d) => { d.it(-0.4 * d.s, -7.4); d.us(3.5 * d.s); }], [1.2, (d) => { d.push(0.8); d.it(0.8 * d.s, -4.7); }], [2.1, (d) => { d.r.pop(); d.it(0.75 * d.s, -6.2); }], [2.9, (d) => { d.push(1.3); d.it(0.8 * d.s, -4.6); }], [3.5, (d) => d.hold()], [3.8, (d) => d.pass()], [5, (d) => d.us(0)]],
  switchback: [[0, (d) => { d.it(0, -9); d.us(-3.3 * d.s); }], [1, (d) => d.it(-1.6 * d.s, -9.4)], [1.35, (d) => { d.us(3.2 * d.s); d.push(1); }], [2.3, (d) => { d.push(1.2); d.it(0.3 * d.s, -5); }], [3.05, (d) => d.hold()], [3.35, (d) => d.pass()], [4.6, (d) => d.us(0)]],
  sweep: [[0, (d) => { d.it(0, -10); d.us(3.6 * d.s); d.push(0.6); }], [1.1, (d) => { d.push(1.4); d.it(0.6 * d.s, -5.2); }], [1.9, (d) => { d.push(1); d.pass(); }], [3.1, (d) => d.us(0)]],
};
const board = canvasTexture(768, 96, () => {}), letter = (name) => board.redraw((g, w, h) => { g.fillStyle = "#050302"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd9a6"; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "6px"; let s = 88; do { g.font = `600 ${s}px ${LABEL}`; s -= 3; } while (g.measureText(name).width > w - 30 && s > 24); g.fillText(name, w / 2, h * 0.56); });

export function createRace({ out, traffic, crew, ramp, hit, sound, calm }) {
  const { me } = traffic, still = calm < 1, came = deck(["behind", "slip", "shoulder", "ahead"]), moved = deck(Object.keys(MOVES)), passed = deck(Object.keys(PASSES)), sides = () => (Math.random() < 0.7 ? -1 : 1) /* mostly on the left, so that the rival is where no words are */, paints = deck(PAINTS), looks = deck([0, 1, 2]);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.108), new THREE.MeshBasicMaterial({ map: board, color: new THREE.Color(2.2, 2.2, 2.2), fog: false })); plate.position.set(0, 1.0, 1.42);
  let r = null, plan = [], clock = 0, mode = "none", age = 0, tools = 0, left = 1, stir = 0, level = 0, surge = 0, wins = 0, passing = 0, want = 0; const view = { turn: 0, wide: 0 };
  const lost = new Set(); // rivals of earlier tasks on their way out
  const run = (list) => { plan = list.map(([t, fn]) => ({ t, fn })); clock = 0; };
  const pop = (n = 26) => { const { x, z } = r; for (const s of [-0.45, 0.45]) out.sparks.emit({ n, pos: V(x + s + out.bendAt(z), 0.34, z + r.tail + 0.1), spread: 0.05, vel: V(0, 0.4, 3.4), speed: 1, colors: FLAME, life: 0.32, size: 0.5, drag: 3 }); sound("rival.pop"); };
  // The gap it keeps: wide at first, close when little is left. Without a measure of progress, time does it, but never all the way.
  const gapNow = (s) => { const near = s?.measured ? 1 - left : Math.min(0.6, age / 90); return -lerp(16.5, 9.8, near); };
  const go = (x, z) => { const free = (X) => !traffic.taken(r, X, z), X = free(x) ? x : [0, ...SIDES].filter(free)[0]; if (X === undefined) return; r.toX = X; r.toZ = Math.min(z, Math.abs(X - me.x) < 2.4 ? -8.9 : -6.9); };
  const next = () => { const long = age > 45, [t, fn] = MOVES[long && stir++ % 3 ? "lead" : moved()]; r.kz = 0.9; r.flare = r.wag = 0; r.slip = 0; run([]); fn(r, go); plan.push({ t: t * (long ? 1.7 : 1) + Math.random(), fn: next }); };
  const leave = (car) => { car.launch = false; car.away = 0; if (car.x > 10.5) car.toX = car.lane = 21; else car.off = false; Object.assign(car, { toZ: -240, kz: 0.75, top: 46, flare: 0, wag: 0, slip: 0 }); lost.add(car); };

  return {
    view, get level() { return level; }, get surge() { return surge; }, // level: 0..1 while we are side by side
    start(e) {
      if (r) { if (mode === "won") { r.toZ = 100; lost.add(r); } else leave(r); r = null; } plate.removeFromParent(); want = 0; wins = 0; left = 1; age = tools = stir = level = 0; mode = "enter"; letter(e.name.toUpperCase()); let way = e.replay ? "here" : came(); if ((way === "slip" && !ramp.free) || (way === "shoulder" && out.truck.g.visible)) way = "behind"; if (way === "slip" || way === "shoulder") crew.clear([7.2], 10, -60);
      const side = SIDES.find((x) => !traffic.near(x, 30, -30)) ?? 3.6, from = { behind: [side, 58], slip: [21, -26], shoulder: [7.7, -118], ahead: [0, -165], here: [0, -24] }[way], car = out.car(e.name.slice(0, 10), { paint: paints(), look: looks() });
      r = traffic.join(car, { x: from[0], z: from[1], rank: 2, kx: 1.9, sway: 6.5, kz: 1, top: 40, off: way === "slip" || way === "shoulder" }); r.body.add(plate); r.gap = gapNow(null);
      r.at = (t, fn) => plan.push({ t: clock + t, fn }); r.side = () => (r.x < 0.1 ? 1 : -1); r.other = () => (Math.abs(r.x) > 1.8 ? 0 : Math.random() < 0.35 ? SIDES[0] : SIDES[1]); r.home = () => (Math.random() < 0.3 ? 0 : 3.6); /* the right is clear of words */ r.pop = pop;
      const ready = () => { mode = "duel"; next(); };
      if (way === "behind") { r.lamps.power(1.6); r.kz = 0.85; go(side, -13); run([[1.7, () => sound("rival.pass", { side })], [3.4, () => { pop(); go(0, r.gap); }], [5.2, ready]]); }
      else if (way === "ahead") { r.kz = 0.7; go(0, r.gap); run([[2.4, () => { r.flare = 1; }], [3.4, () => { r.flare = 0; }], [4.4, ready]]); }
      else if (way === "slip") { r.lane = r.toX = 21; const c = r; ramp.open(-26, () => { if (r !== c || c.x < 12) return; c.merging = true; c.toX = 7.2; c.sway = 9; pop(); sound("rival.pass", { side: 1 }); }, () => { if (r !== c || mode !== "enter") return; c.sway = 6.5; ready(); }, 1, 0.55); run([]); }
      else if (way === "shoulder") { r.still = 1; r.lane = r.toX = 7.7; r.toZ = r.z; r.launch = true; run([]); } else ready();
    },
    tool() { tools++; },
    progress(v) { left = v; },
    // The task is done. Returns how much of a race it was, 0..1.
    end(ok) {
      const heat = clamp((age - 9) / 45 + tools / 16, 0, 1); if (!r) return ok ? heat : 0; if (!ok) { this.lose(); return 0; }
      if (r.x > 10.5) { r.x = 3.6; r.z = -78; r.vx = 0; r.off = false; while (traffic.taken(r, r.x, r.z)) r.z -= 6; } /* still on the slip road, behind the wall: take it from far ahead instead */ mode = "pass"; passing = 0; r.off = false; r.away = 0; r.launch = false; r.wag = r.slip = r.flare = 0; wins = 0; const us = (x) => { want = x; me.kx = 2.3; }, it = (x, z) => { r.toX = x; r.toZ = z; r.kz = 2; }, small = heat < 0.28 || still;
      const pass = () => { r.kz = small ? 0.95 : 0.85; r.toZ = 15; r.top = 40; sound("race.pass", { side: Math.sign(r.x - me.x) || 1, big: !small }); passing = small ? 1 : 2; };
      if (small) { const s = r.x > 1.8 || (r.x > -1.8 && !traffic.near(3.6, 30, -30)) ? 1 : -1; /* the side it goes to */ crew.clear([3.6 * s], 34, -30); const wait = r.z > 0 ? 1.5 : 0; r.top = 55; run([[0, () => it(3.6 * s, wait ? -10 : Math.max(r.z, -13))], [wait + 0.55, () => { surge = 0.9; us(still ? 0 : -0.45 * s); }], [wait + 1.1, pass], [wait + 2.6, () => us(0)]]); /* it may still be coming up from behind */ return heat; }
      const count = (x) => [...crew.cars.values()].filter((c) => Math.abs(c.x - x) < 2 && c.z > -34).length, s = count(-3.6) === count(3.6) ? sides() : count(-3.6) < count(3.6) ? -1 : 1, script = PASSES[passed()];
      crew.clear([0, 3.6 * s], 40, -34); if (Math.abs(r.x) > 4) r.toX = 0;
      const d = { r, s, us, it, pass, push: (k) => { surge = Math.max(surge, k); }, hold: () => { hit(0.12, 0.45); sound("race.level", { side: -s }); } }; run(script.map(([t, fn]) => [t, () => fn(d)])); return heat;
    },
    lose() { want = 0; if (r) { pop(); const old = r; r = null; plan = []; mode = "none"; leave(old); sound("race.lost"); } },
    reset() { for (const c of lost) traffic.leave(c); lost.clear(); if (r) traffic.leave(r); plate.removeFromParent(); r = null; plan = []; mode = "none"; level = surge = want = 0; me.toX = me.x = me.vx = 0; },
    update(dt, { quest, waiting, speed, now }) {
      surge = damp(surge, 0, 1.1, dt); clock += dt; if (r) age += waiting ? 0 : dt;
      if (r?.launch && r.z > -34) { r.launch = false; r.still = 1; r.away = 0.001; pop(40); sound("rival.launch"); } // it stood on the shoulder with its lamps on; now it goes
      if (r?.away) { r.away += dt; r.still = Math.max(0, 1 - r.away / 1.5); r.toZ = r.z; r.slip = Math.sin(r.away * 7) * 0.1 * r.still; if (Math.random() < 0.7) out.sparks.emit({ n: 2, pos: V(r.x + out.bendAt(r.z), 0.3, r.z + 2), spread: 0.8, vel: V(0, 0.8, 4), speed: 1.4, colors: ["#2a2624", "#1c1a1a"], life: 1.4, size: 2.2 }); if (r.still === 0) { r.away = 0; r.off = false; r.slip = 0; mode = "duel"; next(); } }
      const due = plan.filter((p) => p.t <= clock); if (due.length) { plan = plan.filter((p) => p.t > clock); for (const p of due) p.fn(); }
      if (r && passing && mode === "pass" && r.z > 2) { mode = "won"; wins = 0.01; sound("race.won", { big: passing > 1 }); }
      if (want !== me.toX && ![...traffic.all].some((b) => b !== me && !(b === r && want) && Math.abs(b.x - want) < 2.4 && Math.abs(b.z + b.vz * 0.4) < 6.4)) me.toX = want; // not across anyone's nose
      if (wins > 3.7) { r.toZ = 100; r.kz = 0.5; lost.add(r); r = null; mode = "none"; wins = 0; plate.removeFromParent(); }
      if (r) { r.gap = gapNow(quest); if (mode === "duel") { r.toZ = Math.min(r.toZ, waiting ? -15 : -6.9); if (r.wag) r.toX = clamp(Math.sin(now * 2.1) * 1.1, -1.2, 1.2); } if (r.launch) r.flare = Math.floor(now * 2.4) % 2; if (wins) { wins += dt; r.lamps.power(wins < 3.4 && [0, 1, 0, 1, 0, 0, 0, 1][Math.floor((wins + 0.7) * 5) % 8] ? 4 : 1); } }
      for (const c of [...lost, r]) if (c?.still && !c.launch && !c.away) c.still = Math.max(0, c.still - dt / 1.2);
      for (const c of [...lost]) if (c.gone || c.z < -200 || c.z > 90) { lost.delete(c); if (!c.gone) traffic.leave(c); }
      const beside = r && mode === "pass" ? Math.exp(-(((r.z + 4.4) / 2.6) ** 2)) * (Math.abs(r.x - me.x) < 4 ? 1 : 0) : 0; level = damp(level, beside, 5, dt); const to = r ? Math.sign(r.x - me.x) : 0; view.turn = damp(view.turn, level * to * 0.055 * (calm < 1 ? 0 : 1), 4, dt); view.wide = damp(view.wide, mode === "pass" ? surge * 0.05 + level * 0.03 : 0, 4, dt) * (calm < 1 ? 0 : 1);
    },
  };
}
