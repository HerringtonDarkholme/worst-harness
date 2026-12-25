// Everything outside the submarine.   const ocean = createOcean({ renderer });
//   ocean.scene                                    render with the pilot's camera into an HDR target, in linear light
//   ocean.update(dt, { camera, speed, thinking })  speed 0..1
//   ocean.depth(v, now)                            0 just under a bright surface, 1 the seabed with its wreck. `now` skips the way there
//   ocean.light(color?)                            mean light of the sea now, linear RGB, to light the cabin with
//   ocean.dawn(v)                                  1 brings the submarine up through the surface, at dawn
// `lift` (metres) raises the seabed in the view and `back` moves it away, for a console that covers more or less of the glass.
import * as THREE from "three";
import { weave } from "../../engine/weave.js";
import { buildActors, buildHalos } from "./world/actors.js";
import { buildBeast } from "./world/beast.js";
import { createDragon } from "./world/dragon.js";
import { buildDrift } from "./world/drift.js";
import { buildEggs, buildHunters } from "./world/eggs.js";
import { beam, buildOpen } from "./world/open.js";
import { buildRays } from "./world/rays.js";
import { buildRock } from "./world/rock.js";
import { buildShoals } from "./world/shoals.js";
import { buildStoreys } from "./world/storeys.js";
import { drawTiles, HEIGHT, meanLight, tint, W } from "./world/water.js";

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, TOP = 4.6, FLOAT = 0.96; // the highest place while diving, and where the water stands when we are up
// The surface leaves faster than the walls slide by: a bright roof in the sunlit water, a glimmer far above at the start of the twilight, then gone.
const ceiling = (v) => TOP + 15 * Math.min(1, v / 0.2) ** 1.15 + 130 * Math.max(0, (v - 0.13) / 0.32) ** 1.7;
export function createOcean({ renderer, lift = 4.2, back = 3 }) {
  drawTiles(renderer);
  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world); world.position.z = -back;
  const open = buildOpen(scene), rock = buildRock(world), shoals = buildShoals(world), halos = buildHalos(scene), storeys = buildStoreys(world, rock, { shoals, halos }), rays = buildRays(scene), actors = buildActors(scene, rock, halos), animal = buildBeast(scene), dragon = createDragon(scene), eggs = buildEggs(scene, halos, dragon), hunters = buildHunters(scene), drift = buildDrift(scene), flow = new THREE.Vector3();
  const lamp = beam({ length: 30, spread: 0.24, color: [0.45, 0.85, 1] }), aim = new THREE.Vector3(0.30, -0.05, -1).normalize(), wantAim = aim.clone(), spot = new THREE.Vector2(), ray = new THREE.Raycaster(); scene.add(lamp); let aimed = 0, ring = 1e3, ping = 0;
  let want = 0, at = 0, sink = 0, wantDawn = 0, dawn = 0, time = 0, rush = 0;
  const place = () => { const up = dawn * dawn * (3 - 2 * dawn), y = lift - (1 - at) * (HEIGHT - TOP) - up * (TOP - FLOAT) * (1 - at); world.position.y = y; W.uDrop.value = y; open.level(ceiling(at) - up * (TOP - FLOAT) * (1 - at)); W.uSurf.value = ceiling(at) - up * (TOP - FLOAT) * (1 - at); tint(at, dawn); };
  // What the agent does shows in the water, slowly: words that come fast make a current and glitter, reading gathers the shoals, commands wake the
  // vents, writing opens the corals, helpers bring company, and trouble makes the water murky and drives the animals away.
  const feel = { pace: 0, read: 0, run: 0, edit: 0, crew: 0, trouble: 0 }, mood = (dt) => {
    for (const k of Object.keys(feel)) feel[k] = damp(feel[k], weave.mood[k], 0.4, dt); const bad = feel.trouble * (1 - dawn); W.uGlitter.value = feel.pace; W.uGather.value = feel.read * (1 - bad); W.uVent.value = feel.run; W.uOpen.value = feel.edit; W.uCrew.value = feel.crew; W.uFlee.value = smooth(bad, 0.25, 0.9);
    if (bad > 0.01) { W.uExt.value.multiplyScalar(1 + 0.7 * bad); W.uSun.value.multiplyScalar(1 - 0.30 * bad); W.uShafts.value *= 1 - 0.6 * bad; for (const { value: c } of [W.uHaze, W.uAbove]) { c.r *= 1 + 0.35 * bad; c.g *= 1 - 0.18 * bad; c.b *= 1 - 0.42 * bad; } }
  };
  const api = {
    bloom: 0, // 0..1: more jellyfish than the hour asks for
    scene, world, W, storeys, shoals, rays, hunters, ready: false, // true once every picture is on the graphics card
    depth(v, now) { want = clamp(v, 0, 1); if (now) { at = want; sink = 0; place(); storeys.settle(world.position.y); } }, dawn(v, now) { wantDawn = clamp(v, 0, 1); if (now) dawn = wantDawn; },
    rush(v) { rush = v; }, get up() { return dawn; }, // 0..1: how much faster than usual it rises and dives
    light: (out = new THREE.Color()) => meanLight(out), // mean colour and brightness of the sea now, linear
    get at() { return at; }, drone: actors.drone, beacon: actors.beacon, companion: actors.companion, route: actors.route,
    animal, eggs, dragon, // dragon: the goal, see world/dragon.js
    lampAt(x, y) { spot.set(x, y); aimed = 6; }, sonar() { ring = 0; },
    update(dt, { camera, speed = 0, thinking = false } = {}) {
      if (!api.ready) warm(); time += dt; W.uTime.value = time; W.uSpeed.value = damp(W.uSpeed.value, speed, 1.6, dt); dawn = clamp(dawn + clamp((wantDawn - dawn) * 3, -1, 1) * dt * (0.3 + 0.75 * rush), 0, 1);
      const fast = 0.045 + 0.5 * rush, goal = clamp((want - at) * (0.35 + 1.6 * rush), -fast, fast); /* a few per cent of context take several seconds: the way down is long */ sink = damp(sink, goal, 1.1 + 2 * rush, dt); at = clamp(at + sink * dt, 0, 1); place(); storeys.update(world.position.y, time); mood(dt);
      const fall = sink * (HEIGHT - TOP); flow.set(0.05 + 0.55 * feel.pace, fall / (1 + Math.abs(fall) / 40) - 0.05, 0.25 + W.uSpeed.value * 2.6); open.flow(dt, flow);
      if ((aimed -= dt) > 0 && camera) { ray.setFromCamera(spot, camera); wantAim.copy(ray.ray.direction); } else wantAim.set(0.30 + 0.10 * Math.sin(time * 0.17), -0.045 + 0.02 * Math.sin(time * 0.23) - 0.10 * smooth(at, 0.80, 0.92) * (1 - smooth(at, 0.95, 1)), -1).normalize(); aim.lerp(wantAim, 1 - Math.exp(-2.2 * dt)).normalize();
      W.uLampP.value.set(0, 0.1, -1.1); W.uLampD.value.copy(aim); W.uLamp.value = damp(W.uLamp.value, (0.15 + 0.6 * W.uDeep.value) * (1 - dawn) * (1 - 0.9 * eggs.hush), 2, dt); lamp.position.copy(W.uLampP.value); lamp.lookAt(lamp.position.clone().sub(aim)); lamp.power.value = 0.012 * W.uLamp.value * W.uDeep.value ** 2 * (1 + 5 * smooth(at, 0.45, 0.7)); /* and it looks down for the ground when the ground is near */
      if (thinking && (ping -= dt) < 0) { ring = 0; ping = 4.2; } ring += dt * 15; W.uSonar.value.set(0, 0.4, -1, ring); W.uPing.value = Math.max(0, 1 - ring / 95) ** 1.4 * Math.min(1, ring / 3) * 0.9;
      const sea = ceiling(at) - dawn * dawn * (3 - 2 * dawn) * (TOP - FLOAT) * (1 - at); actors.update(dt, sea, eggs.playing === "whale"); animal.update(dt, time); eggs.update(dt, camera); dragon.update(dt); hunters.update(dt, time, sea, dragon.act === "rise" || dawn > 0.5 || feel.trouble > 0.45); rays.update(dt, dragon.act === "rise" || dawn > 0.5); drift.update(dt, Math.min(1, weave.mood.hush + api.bloom), dragon.act === "rise"); halos.flush();
    },
  };
  place(); storeys.settle(world.position.y); halos.flush();
  // Upload everything, hidden visitors too; otherwise the first of each would stutter. In the first update after the pictures are decoded. The shaders are
  // begun by the first render() (index.js): that one is a rehearsal, and engine/ready.js has them translated a few at a time. Here it was all of them in one go.
  const probe = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), into = (f) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(probe); f(); renderer.setRenderTarget(was); };
  const pictures = new Set(); scene.traverse((o) => { for (const u of Object.values(o.material?.uniforms ?? {})) if (u.value?.isTexture && !u.value.isRenderTargetTexture) pictures.add(u.value); });
  const warm = () => { if (![...pictures].every((t) => t.image && t.image.complete !== false)) return; const was = []; scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); into(() => renderer.render(scene, eye)); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } probe.dispose(); api.ready = true; };
  return api;
}
