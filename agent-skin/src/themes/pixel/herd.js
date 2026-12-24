// The animals are the subagents. One that starts to work walks in from the beach to its place, one that is done walks away. The same kind of subagent is always the same animal, as long as it is free.
// A few more, without names, live on the islet and belong to nobody. All of them do little: a step, a look round, a bite of grass, and mostly nothing.
//   herd.set([{ id, name, kind, over }])   who is at work, the oldest first      herd.at(x, y)   -> id of the one under the pointer      herd.tags   [{ id, text, x, y, near, failed }] over their heads, in the window; only the three nearest always show their name
import * as THREE from "three";
import { ANIMALS, posed } from "./animals.js";
import { BLOCKS } from "./blocks.js";
import { BED, MORE, POST, REST, SEATS, WADE } from "./coast.js";

const KINDS = ["dog", "hen", "pig", "sheep", "cat", "goat"], GATE = [9.8, 6.4], HILL = [6.6, -9.4], GRAZE = new Set(["sheep", "goat"]), TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), near = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const hash = (t) => { let h = 7; for (const c of `${t}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, KNOWN = { explore: "dog", scout: "dog", review: "cat", reviewer: "cat", "code-review": "cat", plan: "goat", planner: "goat", test: "hen", tester: "hen", archivist: "sheep", docs: "sheep", breaker: "pig", "general-purpose": "pig" };
export const animalOf = (type) => KNOWN[`${type}`.toLowerCase().trim()] ?? KINDS[hash(type) % 6];

export function createHerd({ stage, still, say = () => {} }) {
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), up = new THREE.Vector3(1, 1, 1), qt = new THREE.Quaternion(), eu = new THREE.Euler(); let now = 0, list = [], more = 0, tags = [];
  const make = (kind, own) => {
    const names = Object.keys(ANIMALS[kind].parts), mover = stage.mover({ parts: names.length }, (q, part) => names.forEach((n, i) => { part(i); for (const [x, y, z, w, h, d, paint] of ANIMALS[kind].parts[n].boxes) q.box(m4.identity(), x, y, z, w, h, d, paint); })); mover.show = false;
    return { kind, own, names, mover, id: null, name: "", state: "away", x: 0, y: 0, z: 0, ry: 0, to: null, path: [], pose: "stand", sit: 0, walk: 0, hop: 0, look: 0, tilt: 0, head: 0, bite: 0, tail: 0, next: 2 + Math.random() * 6, idle: null, moved: true };
  };
  const animals = [...KINDS.map((k) => make(k, true)), ...["sheep", "hen"].map((k) => make(k, false))], free = animals.filter((a) => !a.own), /* what one stands on there, for somebody who comes at the height `from` */ ground = (x, z, from = 0) => { if (x > BED[0] && x < BED[0] + 2 && z > BED[2] && z < BED[2] + 1) return 0.56; const w = stage.land.coast.world, a = Math.floor(x), b = Math.floor(z); for (let y = Math.floor(from + 1.01); y > -2; y--) if (w.get(a, y, b) && !BLOCKS[w.get(a, y, b)].plant) return y + 1; return WADE; }, blobs = stage.blobs;
  free.forEach((a, i) => { const [x, y, z, ry] = REST[i]; Object.assign(a, { state: "home", x, y, z, ry, home: [x, z] }); a.mover.show = true; });
  const go = (a, x, z, ry, then) => { a.path = [[x, z]]; a.turn = ry; a.then = then; a.state = "walk"; a.pose = "stand"; };
  const enter = (a) => { [a.x, a.z] = a.kind === "goat" ? HILL : GATE; a.y = ground(a.x, a.z, a.kind === "goat" ? 9 : 0); a.ry = a.kind === "goat" ? 0 : -2.6; a.sit = 0; }, gone = (a) => { a.state = "away"; a.mover.show = false; }, leave = (a, quick) => { a.id = null; a.name = ""; a.failed = 0; if (still || quick) gone(a); else go(a, ...(a.kind === "goat" ? HILL : GATE), 0, () => gone(a)); };
  const place = (a) => { const [x, y, z, ry, pose] = SEATS[a.kind]; if (still) { Object.assign(a, { x, z, ry, y, state: "seat", pose, sit: pose === "sit" ? 1 : 0, moved: true }); return; } go(a, x, z, ry, () => { a.state = "seat"; a.pose = pose; }); };
  const herd = {
    get tags() { return tags; }, get list() { return list; }, get more() { return more; }, animals,
    /** quick: they are simply there, when a session is opened again */
    set(who, quick = false) {
      list = who; const here = who.slice(0, KINDS.length); more = who.length - here.length;
      for (const a of animals) if (a.own && a.id && !(a.failed > now) && !here.some((w) => w.id === a.id)) leave(a, quick);
      for (const w of here) {
        let a = animals.find((x) => x.id === w.id); if (a) { a.name = w.name; continue; } const want = animalOf(w.kind), open = animals.filter((x) => x.own && !x.id); a = open.find((x) => x.kind === want) ?? open.find((x) => x.state === "away") ?? open[0]; if (!a) continue;
        a.id = w.id; a.name = w.name; if (a.state === "away") enter(a); a.mover.show = true; place(a); if (quick) { const [x, y, z, ry, pose] = SEATS[a.kind]; Object.assign(a, { x, z, ry, y, state: "seat", pose, path: [], sit: pose === "sit" ? 1 : 0 }); }
      }
    },
    /** All that are there hop for joy, the ones of nobody too */ cheer() { if (!still) for (const [n, a] of animals.entries()) if (a.mover.show && a.state !== "walk") a.joy = 1.3 + (n % 3) * 0.16; return animals.filter((a) => a.mover.show && a.joy).slice(-4).map((a) => () => [a.x, a.y + ANIMALS[a.kind].tall + 0.15, a.z]); }, /** One that failed stays a few seconds more, with its name */ fail(id) { const a = animals.find((x) => x.id === id); if (a) a.failed = now + 7; },
    /** The one that did something just now looks up */ stir(id) { const a = animals.find((x) => x.id === id); if (a) { a.look = 0; a.head = 0; a.bite = 0; a.idle = null; a.next = 3 + Math.random() * 5; } },
    settle() { for (const a of animals) { a.y = ground(a.x, a.z, a.y); a.moved = true; } },
    update(dt, { calm = 1 } = {}) {
      now += dt; let any = false;
      for (const [n, a] of animals.entries()) {
        if (a.failed && now > a.failed) { a.failed = 0; if (!list.some((w) => w.id === a.id)) leave(a); }
        if (!a.mover.show) { blobs[n].w = 0; continue; } let move = 0;
        if (a.state === "walk") { const [tx, tz] = a.path[0], dx = tx - a.x, dz = tz - a.z, far = Math.hypot(dx, dz), speed = a.own ? 1.7 : 0.5, step = Math.min(far, speed * dt), want = Math.atan2(dx, dz); if (far > 0.04) { a.ry += near(want - a.ry) * (1 - Math.exp(-7 * dt)); a.x += (dx / far) * step; a.z += (dz / far) * step; move = 1; } else if (a.path.length > 1) a.path.shift(); else { const d = near(a.turn - a.ry); a.ry += d * (1 - Math.exp(-6 * dt)); any = true; if (Math.abs(d) < 0.03) { a.ry = a.turn; const then = a.then; a.then = null; a.state = "stay"; then?.(); } } }
        else if (!still && (a.next -= dt * calm) < 0) { // now and then: look round, tilt the head, eat; the ones of nobody also go a few steps
          a.next = 4 + Math.random() * 11; const r = Math.random(); a.look = 0; a.tilt = 0; a.bite = 0; if (r < 0.4) { a.look = (Math.random() - 0.5) * 1.3; } else if (r < 0.52) a.tilt = (Math.random() - 0.5) * 0.5; else if (r < 0.72 && a.sit < 0.1) { a.bite = 1; a.next = 3 + Math.random() * 4; } else if (r < 0.8) a.tail = 1.6; else if (!a.own && r < 0.95) { const x = clamp(a.home[0] + (Math.random() - 0.5) * 1.1, 6.6, 12), z = clamp(a.home[1] + (Math.random() - 0.5) * 1.1, -9, -6.4); if (ground(x, z, 1) === 1) go(a, x, z, Math.random() * 2.4 - 1.2, () => { a.state = "home"; }); }
        }
        const floor = ground(a.x, a.z, a.y), was = a.y; a.y = still ? floor : damp(a.y, floor, 9, dt); a.walk = still ? 0 : damp(a.walk, move, 9, dt); a.hop += dt * (a.own ? 10.5 : 5); a.sit = still ? (a.pose === "sit" ? 1 : 0) : damp(a.sit, a.pose === "sit" && a.state !== "walk" ? 1 : 0, 5, dt); const kn = still ? 1 : 1 - Math.exp(-3.4 * dt), from = [a.head, a.tiltNow ?? 0, a.down ?? 0]; a.head += (a.look - a.head) * kn; a.tiltNow = from[1] + (a.tilt - from[1]) * kn; a.down = from[2] + (a.bite - from[2]) * kn; a.tail = Math.max(0, a.tail - dt); a.joy = Math.max(0, (a.joy ?? 0) - dt); const up1 = a.joy > 0 && a.joy < 1.3 ? Math.abs(Math.sin((a.joy / 1.3) * Math.PI * 3)) * 0.34 * Math.min(1, a.joy * 1.4) : 0;
        const live = move || any || Math.abs(a.y - was) > 1e-4 || Math.abs(a.head - from[0]) + Math.abs(a.tiltNow - from[1]) + Math.abs(a.down - from[2]) > 4e-4 || a.tail > 0 || a.joy > 0 || a.up1 > 0 || a.walk > 0.01 || a.moved || (a.sit > 0.004 && a.sit < 0.996);
        if (live) {
          const pose = {}, P = ANIMALS[a.kind].poses.sit, S = ANIMALS[a.kind].poses.stand, swing = Math.sin(a.hop) * 0.62 * a.walk; for (const k of new Set([...Object.keys(P), ...Object.keys(S)])) { const o = {}; for (const c of ["rx", "ry", "rz", "x", "y", "z"]) o[c] = (S[k]?.[c] ?? 0) * (1 - a.sit) + (P[k]?.[c] ?? 0) * a.sit; pose[k] = o; }
          const add = (n, c, d) => { (pose[n] ??= {})[c] = (pose[n][c] ?? 0) + d; }; add("fl", "rx", swing); add("br", "rx", swing); add("fr", "rx", -swing); add("bl", "rx", -swing); add("head", "ry", a.head * (1 - a.down)); add("head", "rz", a.tiltNow); const eat = a.down * (a.kind === "hen" ? 0.9 : a.kind === "goat" ? 1.1 : 0.8); add("head", "rx", eat * (1 + 0.08 * Math.sin(now * 7))); if (GRAZE.has(a.kind)) { add("head", "y", -3 * a.down); add("head", "z", a.down); } if (a.kind === "hen") add("body", "rx", 0.45 * a.down); if (a.tail) add("tail", a.kind === "cat" ? "ry" : "rz", Math.sin(now * (a.kind === "cat" ? 3 : 16)) * 0.5 * Math.min(1, a.tail));
          const at = posed(a.kind, pose); a.names.forEach((n, i) => a.mover.pm[i].copy(at[n])); a.mover.at.compose(v.set(a.x, a.y + Math.abs(Math.sin(a.hop)) * 0.05 * a.walk + up1, a.z), qt.setFromEuler(eu.set(0, a.ry, 0)), up); a.mover.stand(a.x, a.y, a.z); a.mover.touch();
        } a.up1 = up1; a.moved = false; const size = { hen: 0.75, cat: 0.95, dog: 1.15, goat: 1.35, sheep: 1.6, pig: 1.45 }[a.kind]; blobs[n].set(a.x, floor, a.z, size);
      }
      // names over their heads: the nearest one keeps its place, the others go up until nothing lies on another
      tags = []; const from = stage.spot(POST + 0.5, 1, 0)[0]; /* names never lie over the post */ const all = animals.filter((a) => a.own && a.id && a.mover.show).map((a) => { const [x, y] = stage.spot(a.x, a.y + ANIMALS[a.kind].tall * (a.sit > 0.5 && GRAZE.has(a.kind) ? 0.8 : 1) + 0.24, a.z); return { id: a.id, text: a.name, x, y, z: a.z, failed: a.failed > now }; }); if (more > 0) { const [x, y] = stage.spot(MORE[0] + 0.3, MORE[1] + 1.9, MORE[2]); all.push({ id: null, text: `+${more}`, x, y, z: MORE[2] }); } tags = all.sort((a, b) => b.z - a.z); tags.filter((t) => t.id).forEach((t, i) => { t.near = i < 3; }); for (const t of tags) t.from = from;
    },
    at(x, y) { let best = null; for (const a of animals) { if (!a.own || !a.id || !a.mover.show) continue; const tall = ANIMALS[a.kind].tall, [u, top] = stage.spot(a.x, a.y + tall, a.z), [, low] = stage.spot(a.x, a.y, a.z), w = Math.max(14, (low - top) * 0.55); if (x > u - w && x < u + w && y > top - 6 && y < low + 6 && (!best || a.z > best.z)) best = a; } return best && { id: best.id, box: [best.x - 0.45, best.y, best.z - 0.45, best.x + 0.45, best.y + ANIMALS[best.kind].tall, best.z + 0.45] }; },
    dispose() { for (const a of animals) a.mover.drop(); },
  };
  void say; return herd;
}
