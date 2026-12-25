// A skill is a module that comes up out of the dark. Two arms swing in, take it and lock it to the hull beside the window; its lamp
// burns for as long as the skill is in use. dock.take(name), dock.update(dt, names in use)
import * as THREE from "three";
import { forge, hull } from "./hull.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, LOCK = 1.35, LAMP = [0.35, 1.1, 0.78], UP = V(0, 1, 0);
const turned = (g, x, y, z, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); return g.translate(x, y, z); }, cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const module = () => forge([
  [new THREE.CapsuleGeometry(0.17, 0.30, 10, 28), 1], [turned(cyl(0.186, 0.186, 0.05), 0, 0.13, 0), 0], [turned(cyl(0.186, 0.186, 0.05), 0, -0.13, 0), 0], [turned(new THREE.TorusGeometry(0.098, 0.022, 10, 32), 0, 0, 0.165), 0], [turned(new THREE.SphereGeometry(0.088, 24, 14), 0, 0, 0.125), 2], [turned(cyl(0.05, 0.075, 0.09), 0, 0.35, 0), 0],
  ...[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + 0.52; return [turned(new THREE.BoxGeometry(0.02, 0.18, 0.11), Math.sin(a) * 0.2, -0.27, Math.cos(a) * 0.2 - 0.02), 0]; }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return [turned(new THREE.SphereGeometry(0.014, 8, 6), Math.sin(a) * 0.098, Math.cos(a) * 0.098, 0.186), 0]; })]);
const limb = (len, r) => forge([[turned(cyl(r, r * 1.2, len, 16), 0, len / 2, 0), 0], [turned(cyl(r * 0.45, r * 0.45, len * 0.8, 10), r * 1.7, len / 2, 0), 0], [new THREE.SphereGeometry(r * 1.75, 18, 12), 1]]), hand = () => forge([[turned(new THREE.TorusGeometry(0.115, 0.03, 10, 22, Math.PI), 0, 0, 0, Math.PI / 2, 0), 1], [new THREE.SphereGeometry(0.055, 14, 10), 0]]);

export function createDock({ stage, front, say, jolt }) {
  const geo = module(), upper = limb(0.62, 0.042), lower = limb(0.62, 0.034), claw = hand(), q = V(), w = V(), elbow = V(), wrist = V();
  // One berth on each side, in the open water between the frame and the words; the right one is used first.
  const berths = [1, -1].map((s) => { const body = hull(front.gleam, { paint: [0.50, 0.30, 0.07] }), arm = hull(front.gleam, { paint: [0.42, 0.13, 0.03] }), root = new THREE.Group(), pod = new THREE.Mesh(geo, body); root.visible = false; root.add(pod); const arms = [1, -1].map((k) => { const a = new THREE.Mesh(upper, arm), b = new THREE.Mesh(lower, arm), c = new THREE.Mesh(claw, arm); root.add(a, b, c); return { k, a, b, c, base: V(s * 4.02, 0.92 + k * 0.62, -5.0) }; }); stage.add(root); return { s, root, pod, body, arms, home: V(s * 3.10, 0.86, -4.86), name: null, t: 0, out: 0, on: 0, locked: false }; });
  // Two bones between a shoulder and a wrist; the elbow bends away from the other arm.
  const reach = (arm, to, k) => { q.copy(to).sub(arm.base); const d = Math.min(1.2, q.length()), way = q.normalize(), h = Math.sqrt(Math.max(0, 0.62 ** 2 - (d / 2) ** 2)); w.set(0, k, 0).addScaledVector(way, -way.y * k).normalize(); elbow.copy(arm.base).addScaledVector(way, d / 2).addScaledVector(w, h); wrist.copy(arm.base).addScaledVector(way, d); arm.a.position.copy(arm.base); arm.a.quaternion.setFromUnitVectors(UP, w.copy(elbow).sub(arm.base).normalize()); arm.b.position.copy(elbow); arm.b.quaternion.setFromUnitVectors(UP, w.copy(wrist).sub(elbow).normalize()); arm.c.position.copy(wrist); };
  let shown = null, left = 0;
  return {
    get name() { return left > 0 ? shown : null; },
    take(name) {
      shown = name; left = LOCK + 3.2; const same = berths.find((b) => b.name === name && !b.out); if (same) { same.on = 2.2; left = 3; say("skill.again", { pan: same.s * 0.5 }); return; }
      const b = berths.find((x) => !x.name) ?? berths[0]; Object.assign(b, { name, t: 0, out: 0, on: 0, locked: false }); b.root.visible = true; say("skill.come", { pan: b.s * 0.5 });
    },
    clear() { for (const b of berths) { b.name = null; b.root.visible = false; } left = 0; },
    update(dt, used) {
      left -= dt;
      for (const b of berths) {
        if (!b.name) continue; b.t += dt; if (b.locked && !b.out && b.t > 2.6 && !used.includes(b.name)) { b.out = 0.001; say("skill.leave", { pan: b.s * 0.5 }); } if (b.out) b.out += dt; if (b.out > 2) { b.name = null; b.root.visible = false; continue; }
        const { s, pod, home } = b, come = smooth(0, LOCK, b.t), go = smooth(0.35, 2, b.out), swing = smooth(0.35, LOCK, b.t) * (1 - smooth(0.0, 0.55, b.out)), knock = b.locked && !b.out ? Math.exp(-(b.t - LOCK) * 7) * Math.sin((b.t - LOCK) * 42) * 0.018 : 0;
        pod.position.set(home.x + s * 5.4 * (1 - come) ** 1.6 + s * 0.5 * go + knock * s, home.y - 1.9 * (1 - come) ** 2 - 2.6 * go * go, home.z - 9 * (1 - come) ** 1.6 - 3.4 * go + knock); pod.rotation.set(0.5 * (1 - come) + 0.6 * go, -s * 0.30 + (1 - come) * 2.4 * s, s * 0.06 + 0.5 * (1 - come) * s - 0.3 * go * s);
        for (const a of b.arms) { const grip = V(home.x + s * 0.20 + knock * s, home.y + a.k * 0.13, home.z), rest = V(s * 4.35, home.y + a.k * 0.9, -5.5); q.copy(rest).lerp(grip, swing); q.y += a.k * Math.sin(swing * Math.PI) * 0.22; const to = q.clone(); reach(a, to, a.k); a.c.rotation.set(0, 0, 0); a.c.rotation.y = -s * Math.PI / 2; }
        if (!b.locked && b.t >= LOCK) { b.locked = true; b.on = 2.4; jolt(0.32); say("skill.lock", { pan: b.s * 0.5 }); for (const k of [0.13, -0.13]) front.emit({ n: 13, at: V(home.x + s * 0.16, home.y + k, home.z + 0.12), spread: 0.05, speed: 0.55, color: [0.8, 1.05, 1.1], power: 1, size: 0.03, life: 1.8, kind: "bubble", rise: 0.9, drag: 1.8 }); }
        if (!b.locked) front.emit({ n: 40 * dt, at: pod.position, spread: 0.12, color: [0.75, 1.05, 1.15], power: 0.7, size: 0.035, life: 1.4, kind: "bubble", rise: 0.7, drag: 1.4 });
        const want = b.locked && !b.out ? 0.85 + 0.15 * Math.sin(b.t * 1.6) : b.out ? 0 : 0.25; b.on += (want - b.on) * (1 - Math.exp(-dt * (b.on > want ? 2.2 : 8))); b.body.uniforms.uLight.value.setRGB(...LAMP).multiplyScalar(b.on * 0.55); q.copy(pod.position); q.z += 0.24; q.x -= s * 0.07; if (b.on > 0.02) { front.disc(q, 0.55, LAMP, 0.26 * b.on); front.light(q.clone(), LAMP, 0.55 * b.on, 1); }
      }
    },
  };
}
