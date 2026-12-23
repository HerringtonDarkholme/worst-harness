// Things that stand by the road and come toward us: a slip road, a speed camera (commit), a toll gate (push), a barrier (denied), and fireworks far off (pr).
import * as THREE from "three";
import { createKit } from "./world/kit.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), STEEL = { color: 0x6d6f70, rough: 0.42, metal: 0.8 }, DARK = { color: 0x1a1b1d, rough: 0.6, metal: 0.4 }, WHITE = { color: 0xd8d6cc, rough: 0.3, retro: 0.8 }, RED = { color: 0xb01408, rough: 0.35, retro: 0.9 }, YELLOW = { color: 0xc99a14, rough: 0.4, retro: 0.6 };

const cameraPost = () => { const k = createKit(); k.rod(0.07, 3.3, STEEL, [0, 1.65, 0], [0, 0, 0], 12); k.slab(0.46, 0.62, 0.5, 0.05, YELLOW, [0, 3.4, 0]); k.box(0.47, 0.07, 0.52, DARK, [0, 3.12, 0]); k.slab(0.3, 0.17, 0.04, 0.02, DARK, [0, 3.52, 0.26]); k.rod(0.07, 0.06, DARK, [0, 3.29, 0.27], [Math.PI / 2, 0, 0], 16); return k.build(); };
const tollFrame = () => { const k = createKit(); for (const x of [-5.75, 9.4]) { k.slab(0.34, 6.4, 0.5, 0.05, STEEL, [x, 3.2, 0]); k.slab(0.55, 1.1, 0.8, 0.06, DARK, [x, 0.55, 0.1]); k.slab(0.36, 0.5, 0.36, 0.06, YELLOW, [x, 1.05, 0.62]); } k.slab(15.6, 0.62, 0.7, 0.08, DARK, [1.82, 6.3, 0]); k.box(15.2, 0.05, 0.02, { color: 0xffb673, glow: 5 }, [1.82, 6.02, 0.36]); for (const x of [-3.6, 0, 3.6, 7.2]) k.slab(0.86, 0.86, 0.16, 0.05, DARK, [x, 6.3, 0.4]); return k.build(); };
const tollArm = (side) => { const k = createKit(); for (let i = 0; i < 10; i++) k.box(0.68, 0.13, 0.07, i % 2 ? WHITE : RED, [side * (0.5 + i * 0.7), 0, 0]); k.slab(0.5, 0.26, 0.24, 0.05, DARK, [-side * 0.1, 0, 0]); for (let i = 1; i < 10; i += 3) k.box(0.1, 0.05, 0.02, { color: 0xff1a08, glow: 9 }, [side * (0.5 + i * 0.7), 0.1, 0.05]); return k.build(); };
const barrier = () => { const k = createKit(); for (const [y, s] of [[0.95, 0], [0.55, 1]]) for (let i = 0; i < 6; i++) k.box(0.165, 0.24, 0.04, (i + s) % 2 ? WHITE : RED, [-0.41 + i * 0.165, y, 0]); for (const x of [-0.42, 0.42]) { k.rod(0.025, 1.1, STEEL, [x, 0.55, -0.04], [0, 0, 0], 8); k.slab(0.12, 0.08, 0.5, 0.02, DARK, [x, 0.04, 0]); k.rod(0.09, 0.07, DARK, [x, 1.19, 0], [Math.PI / 2, 0, 0], 14); } return k.build(); };

export function createSignals({ out, sound, calm }) {
  const { scene, parts, sparks, blast, rig } = out, still = [], place = (o) => { const g = new THREE.Group(); g.visible = false; g.add(...o); g.traverse((m) => { m.frustumCulled = false; }); scene.add(g); return g; }, mesh = (g) => new THREE.Mesh(g, parts);
  const bulb = out.flare([[0, 3.52, 0.34]], { color: [1, 0.97, 0.92], size: 1.7, gleam: 0.018 }), camera = place([mesh(cameraPost()), bulb]);
  const arms = [[-5.72, 1], [9.37, -1]].map(([x, s]) => { const a = mesh(tollArm(s)); a.position.set(x, 1.05, 0.62); return a; }), lights = [-3.6, 0, 3.6, 7.2].map((x) => [x, 6.3, 0.52]), stop = out.flare(lights, { color: [1, 0.05, 0.02], size: 0.62, gleam: 0.006 }), go = out.flare(lights, { color: [0.1, 1, 0.34], size: 0.62, gleam: 0.006 }), toll = place([mesh(tollFrame()), ...arms, stop, go]);
  const warn = out.flare([[-0.42, 1.19, 0.06], [0.42, 1.19, 0.06]], { color: [1, 0.3, 0.05], size: 0.4 }), kerb = place([mesh(barrier()), warn]);
  let speedNow = 27, flash = 0, shells = [], gap = null, posts = 0; const FAR = -150;
  // Stands still on the road; `at` is told where it is each frame.
  const stand = (g, z, at) => { const s = still.find((x) => x.g === g); if (s) { if (s.z > -20) return false; s.z = Math.max(s.z, z); s.at = at; s.age = 0; } else still.push({ g, z, at, age: 0 }); g.visible = true; return true; };

  const ramp = {
    get idle() { return !gap && !out.inTunnel; }, get free() { return ramp.idle && !out.truck.g.visible; }, // the truck has the lane beside it
    // Opens the right wall where a car at z can cross it. go: the gap is beside that car; done: it has passed.
    open(z, go, done, long = 1, lead = 0) { gap = { near: posts + Math.floor(-112 / 30) * 30 - 2, long: 56 * Math.ceil(long), z, go, done, lead }; },
  };
  return {
    ramp,
    commit() { let fired = false; stand(camera, -84, (z) => { if (z > -19 && !fired) { fired = true; flash = 1; blast.tint(0.85, 0.93, 1); sound("shutter"); } bulb.power(fired ? flash * 9 * calm : 0); }); camera.position.x = 9.2; },
    push() { let up = 0, open = false; go.power(0); stop.power(2.2); for (const a of arms) a.rotation.z = 0; stand(toll, -138, (z, dt) => { if (!open && z > -32 - speedNow * 0.95) { open = true; sound("gate"); } if (open) up = Math.min(1, up + dt / 0.85); const k = up * up * (3 - 2 * up); arms[0].rotation.z = k * 1.42; arms[1].rotation.z = -k * 1.42; if (up > 0.35) { stop.power(0); go.power(2.4); } }); },
    denied() { const left = Math.random() < 0.4; if (stand(kerb, -62, (z, dt, age) => warn.power((Math.floor(age * 4) % 2 ? 2.6 : 0.4) * (0.5 + 0.5 * calm)))) kerb.position.x = left ? -5.42 : 9.0; },
    fireworks() { const tints = [["#ffcf8a", "#ff9a3c", "#fff1d6"], ["#ffe9c4", "#ffb868"], ["#ff8a5a", "#ffd9a0"], ["#cfe2ff", "#fff4e0"]]; for (let i = 0; i < 6; i++) shells.push({ t: 0.1 + i * 0.52 + Math.random() * 0.25, x: 34 + Math.random() * 40, y: 52 + Math.random() * 30, colors: tints[i % 4], up: true, big: i === 5 }); },
    reset() { for (const s of still) s.g.visible = false; still.length = 0; shells = []; gap = null; rig.uGore.value.set(9998, 9999); },
    update(dt, { speed, scroll }) {
      speedNow = Math.max(20, speed); posts = ((scroll % 30) + 30) % 30; flash = Math.max(0, flash - dt * 5.5); if (flash) { blast.position.set(8.4, 3.4, camera.position.z + 2); blast.intensity = flash * flash * 620 * calm; }
      for (const s of [...still]) { s.z += speed * dt; s.age += dt; s.g.position.z = s.z; s.g.position.y = out.inTunnel ? -40 : 0; s.at(s.z, dt, s.age); if (s.z > 26) { s.g.visible = false; still.splice(still.indexOf(s), 1); } } // the road bends only far away, where nobody can tell
      if (gap) { gap.near += speed * dt; rig.uGore.value.set(gap.near - gap.long, gap.near); if (gap.go && gap.near + gap.lead * speed > gap.z + 10) { gap.go(); gap.go = null; } if (gap.near - gap.long > gap.z + 12 && !gap.go && gap.done) { gap.done(); gap.done = null; } if (gap.near - gap.long > 40) { gap.done?.(); gap = null; rig.uGore.value.set(9998, 9999); } }
      shells = shells.filter((s) => { if ((s.t -= dt) > 0) return true; const z = -235; if (s.up) { s.up = false; s.t = 0.75; sparks.emit({ n: 14, pos: V(s.x, 12, z), spread: 0.4, vel: V(0, 64, 0), speed: 1.5, colors: ["#ffcf9a"], life: 1, size: 0.9, drag: 0.6, delay: 0.12 }); return true; }
        const p = V(s.x, s.y, z); sparks.emit({ n: s.big ? 420 : 220, pos: p, spread: 0.2, speed: s.big ? 40 : 28, colors: s.colors, life: 2, size: 1.35, gravity: 5, drag: 1.7 }); sparks.emit({ n: 5, pos: p, spread: 0.5, speed: 1, colors: s.colors, life: 0.5, size: 9 }); sound("firework", { big: s.big }); return false; });
      return flash > 0.02;
    },
  };
}
