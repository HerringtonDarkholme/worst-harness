import * as THREE from "three";
import { GLASS } from "./shaders.js";
import { createFaces } from "./faces.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), FONT = (px, w = 600) => `${w} ${px}px 'Barlow Condensed'`;
// What the plates offer until the agent says otherwise (see `choices` in core.js).
const short = (name) => name.replace(/^claude-([a-z]+)-?/, (_, f) => `${f[0].toUpperCase()}${f.slice(1)} `).replace(/-\d{8}$/, "").replace(/(\d)-(\d)/, "$1.$2").trim(); // claude-opus-5-6 becomes Opus 5.6
const DEFAULTS = { models: ["Haiku", "Sonnet", "Opus"], efforts: ["low", "medium", "high", "xhigh", "max"], modes: ["Plan", "Manual", "Accept edits", "Auto"] };
export const SWITCHES = [["compact", "rest"], ["rewind", "rewind"], ["diff", "diff"], ["plan", "plan"], ["tasks", "tasks"], ["usage", "usage"]];

export function buildInterior(env, tOut, tMirror, parts) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.42;
  const { node, face, hit } = parts; scene.add(parts.root);
  const controls = [], control = (mesh, name, hint, payload) => { mesh.traverse((o) => { o.userData.control = { name, hint, payload }; }); controls.push(mesh); return mesh; };

  // ---- glass
  const lerp = THREE.MathUtils.lerp, W = 40, H = 20, pos = [], uv = [], idx = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const u = i / W, v = j / H, b = 1 - (u * 2 - 1) ** 2; pos.push(lerp(lerp(-0.8, 1.51, u), lerp(-0.66, 1.38, u), v), lerp(0.93, 1.63, v), lerp(-0.96, -0.06, v) - b * 0.09); uv.push(u, v); if (i < W && j < H) { const k = j * (W + 1) + i; idx.push(k, k + 1, k + W + 1, k + 1, k + W + 2, k + W + 1); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const glassMat = new THREE.ShaderMaterial({ vertexShader: GLASS.vert, fragmentShader: GLASS.frag, side: THREE.DoubleSide, depthWrite: false, uniforms: { tOut: { value: tOut }, uTime: { value: 0 }, uWet: { value: 1 }, uSplash: { value: 0 }, uWipe: { value: 0 }, uPeriod: { value: 3.4 }, uAspect: { value: 2 }, uFlow: { value: 1 } } });
  { const m = new THREE.Mesh(gg, glassMat); m.renderOrder = -10; scene.add(m); } for (const x of [-0.82, 1.54]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.75), glassMat); m.position.set(x, 1.32, 0.02); m.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; m.renderOrder = -10; scene.add(m); }
  // The glass surface leans back, so the wipers move in its plane.
  const onGlass = (u, v) => { const x = u / 2, b = 1 - (x * 2 - 1) ** 2; return V(lerp(lerp(-0.8, 1.51, x), lerp(-0.66, 1.38, x), v), lerp(0.93, 1.63, v), lerp(-0.96, -0.06, v) - b * 0.09 - 0.012); };
  const inward = V(0, -0.79, 0.61), wipers = [0.42, 1.42].map((px, i) => ({ px, arm: node[`wiper_arm_${i}`], blade: node[`wiper_blade_${i}`] })), lay = (m, a, b) => parts.layWiper(m, a, b, inward);

  // ---- displays: drawn by faces.js, one canvas per glass face, in the shape of that face
  const board = createFaces(parts.aspect), displays = Object.entries(board.faces).map(([n, f]) => (face[n].material = parts.displayMaterial(f.map)));
  const gauge = () => { let at = 0; return { set(v, dt, k = 5) { at += (Math.max(0, v) - at) * (1 - Math.exp(-k * dt)); }, get at() { return at; } }; }, speed = gauge(), heat = gauge(), fuel = gauge(), reserve = gauge(), boost = gauge();
  const leds = Array.from({ length: 13 }, () => ({ material: { color: new THREE.Color() } })), warn = { color: new THREE.Color() }, offer = { ...DEFAULTS }, nitro = {}, levers = []; let press = null, pressed = 0, over = null, clock = 0, angle = 0;
  const zones = [...SWITCHES.map(([n, action]) => ({ name: action, hint: `/${n}` })), { name: "haste", hint: "/fast" }], names = [...SWITCHES.map(([n]) => n), "fast"]; controls.push(hit.touch); parts.zoneControl = (uv) => zones[parts.touchZone(uv)];
  control(hit.mode, "mode", "Permission mode (Shift+Tab)"); control(hit.model, "model", "Model (/model)"); control(hit.effort, "effort", "Effort (/effort)");
  const turn = (i, n) => (n < 2 ? 0 : (i - (n - 1) / 2) * Math.min(0.7, 3.8 / (n - 1)));

  // ---- approve and deny paddles, out of sight until there is something to decide
  const paddles = ["deny", "allow"].map((n, i) => { const s = i ? 1 : -1, p = node[`paddle_${n}`], mat = parts.material[`mark_${n}`], col = i ? [0.12, 1, 0.3] : [1, 0.1, 0.05], lamp = new THREE.PointLight(new THREE.Color(...col), 0, 0.4, 1.6); lamp.position.set(s * 0.077, 0.05, 0.035); p.add(lamp); control(hit[n], "answer", i ? "Allow (right arrow)" : "Deny (left arrow)", { choice: n }); return { p, mat, col, lamp, press: 0 }; });

  // ---- mirror
  face.mirror.material = new THREE.MeshBasicMaterial({ map: tMirror });

  // ---- light
  const lamp = new THREE.SpotLight(0xffa862, 0, 40, 0.42, 0.5, 1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.004; Object.assign(lamp.shadow.camera, { near: 2, far: 16 }); lamp.target.position.set(0.35, 0.9, -0.35); scene.add(lamp, lamp.target);
  const words = new THREE.PointLight(0xffd8ac, 0, 2.6, 1.6); words.position.set(-0.2, 1.24, -0.66); const dials = new THREE.PointLight(0xffa04c, 0, 0.7, 1.5); dials.position.set(0, 0.95, -0.33); const screenGlow = new THREE.PointLight(0x9fc4ff, 0, 0.6, 1.6); screenGlow.position.set(0.19, 1.0, -0.28); const cabin = new THREE.PointLight(0xffc79a, 0.05, 3, 1.4); cabin.position.set(0.5, 1.5, 0.25); const flash = new THREE.PointLight(0xff8840, 0, 9, 1.2); flash.position.set(0.9, 1.25, -1.6); scene.add(words, dials, screenGlow, cabin, flash);

  let wipe = 0; const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  return {
    scene, controls, glass: glassMat.uniforms, speed, heat, fuel, reserve, boost, lights: { lamp, words, dials, screenGlow, cabin, flash }, paddles, warn, leds, nitro,
    drawLcd() {}, drawCommand() {}, nav() {}, drawNav() {}, tape() {}, hover: (n) => { over = n; }, flick: (k) => { press = names[k]; pressed = 0.35; },
    power(v) { for (const m of displays) m.color.setScalar(1.05 * v); parts.setPower(v); dials.intensity = screenGlow.intensity = 0; },
    wipe(dt, fast) { const T = fast ? 1.1 : 3.4; glassMat.uniforms.uPeriod.value = T; const from = wipe * T; wipe = (wipe + dt / T) % 1; glassMat.uniforms.uWipe.value = wipe; const t = wipe * T, f = t < 0.42 ? t / 0.42 : t < 0.53 ? 1 : t < 0.95 ? (0.95 - t) / 0.42 : 0, a = Math.PI * (1 - (0.03 + 0.86 * f)); for (const w of wipers) { const p = (r) => onGlass(w.px + Math.cos(a) * r, Math.max(0.01, -0.06 + Math.sin(a) * r)); lay(w.arm, p(0.02), p(0.6)); lay(w.blade, p(0.16), p(0.95)); } return !dt ? null : t < from ? "out" : from < 0.53 && t >= 0.53 ? "back" : null; }, // which stroke starts now
    // choices from the agent; a current value it did not list is added, so the controls never point at a wrong name
    offer(choices, loadout) { const near = (l) => (l.length <= 5 ? l : l.filter((m, i) => i < 4 || m === l.at(-1))), list = (all, now, base) => { const l = [...new Set(all?.length ? all : base)]; if (now && !l.includes(now)) l.push(now); return l; }, next = { models: near(list(choices?.models?.map((m) => short(m.name)), short(loadout.model), DEFAULTS.models)), efforts: list(choices?.efforts, loadout.effort, DEFAULTS.efforts), modes: list(choices?.modes, loadout.mode, DEFAULTS.modes) }; if (JSON.stringify(next) === JSON.stringify(offer)) return; Object.assign(offer, next); },
    controlsUpdate(dt, loadout) {
      clock += dt; if ((pressed -= dt) < 0) press = null; const s = parts.state(), n = offer.efforts.length; angle = damp(angle, turn(Math.max(0, offer.efforts.indexOf(loadout.effort)), n), 9, dt); node.knob.rotation.z = -angle;
      for (const k of ["mode", "model", "effort"]) parts.setLight(k, over === k ? 0.5 : 0.14, dt);
      board.update(s, { now: clock, rate: speed.at * 200, status: s.thinking ? "Thinking" : "Ready", busy: s.thinking, warn: warn.color.r > 0.3, hover: over, press, offer });
    },
  };
}
