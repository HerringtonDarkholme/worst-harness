import * as THREE from "three";
import { GLASS } from "./shaders.js";
import { createMirror } from "./mirror.js";
import { createFaces, segments } from "./faces.js";
import { short } from "../../engine/names.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// What the glass offers until the agent says otherwise (see `choices` in core.js).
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
  const offer = { ...DEFAULTS }, values = {}, held = {}; let press = null, pressed = 0, clock = 0, angle = 0;
  const zones = [...SWITCHES.map(([n, action]) => ({ name: action, hint: `/${n}` })), { name: "haste", hint: "/fast" }, { name: "help", hint: "What is here, and all shortcuts (?)" }], names = [...SWITCHES.map(([n]) => n), "fast", "? for help"]; controls.push(hit.touch);
  
  control(hit.mode, "mode", "Permission mode (Shift+Tab)"); control(hit.model, "model", "Model (/model)"); control(hit.effort, "effort", "Effort (/effort)");
  const turn = (i, n) => (n < 2 ? 0 : (i - (n - 1) / 2) * Math.min(0.7, 3.8 / (n - 1)));

  // What a hand can do with a control: turn the knob, slide along a pane. Everything is given in client pixels, for the view of this moment.
  const VERB = { effort: "Turn", mode: "Slide", model: "Slide" }, at = (mesh, p, camera, [w, h]) => { mesh.localToWorld(p).project(camera); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
  const grip = (name, camera, screen) => {
    const list = values[name], n = list?.length ?? 0, now = grip.now(name), i = list?.findIndex((v) => v.label === now) ?? -1; if (n < 2) return { cursor: "off" }; if (i < 0) return null; const hint = `${VERB[name]} to set ${name}: ${now}`;
    if (name === "effort") return { hint, grip: { kind: "turn", center: at(node.knob, V(0, 0, 0.0165), camera, screen), step: turn(1, n) - turn(0, n), values: list, at: i } };
    const g = face[name].geometry; g.boundingBox ?? g.computeBoundingBox(); const { min, max } = g.boundingBox, [a, b] = segments(n), spot = (u) => at(face[name], V(lerp(min.x, max.x, u), lerp(min.y, max.y, 0.19), max.z), camera, screen); return { hint, grip: { kind: "slide", from: spot(a), to: spot(b), values: list, at: i } };
  };

  // ---- approve and deny paddles, out of sight until there is something to decide
  const paddles = ["deny", "allow"].map((n, i) => { const s = i ? 1 : -1, p = node[`paddle_${n}`], /* over the gaps between the displays */ mat = parts.material[`mark_${n}`], col = i ? [0.12, 1, 0.3] : [1, 0.1, 0.05], lamp = new THREE.PointLight(new THREE.Color(...col), 0, 0.4, 1.6), at = new THREE.Vector3(s * 0.077, 0.05, 0.035); p.parent.add(lamp); /* beside the paddle, not inside: hiding a lamp makes every material compile again */ p.position.x = i ? 0.206 : 0.042; control(p, "answer", i ? "Allow (right arrow)" : "Deny (left arrow)", { choice: n }); return { p, mat, col, lamp, press: 0, light(v) { lamp.position.copy(p.position).add(at); lamp.intensity = v; } }; });

  // ---- mirror
  const mirror = createMirror(face.mirror, node.mirror, tMirror);

  // ---- light
  const lamp = new THREE.SpotLight(0xffa862, 0, 40, 0.42, 0.5, 1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.004; Object.assign(lamp.shadow.camera, { near: 2, far: 16 }); lamp.target.position.set(0.35, 0.9, -0.35); scene.add(lamp, lamp.target);
  const words = new THREE.PointLight(0xffd8ac, 0, 2.6, 1.6); words.position.set(-0.2, 1.24, -0.66); const cabin = new THREE.PointLight(0xffc79a, 0.05, 3, 1.4); cabin.position.set(0.5, 1.5, 0.25); const flash = new THREE.PointLight(0xff8840, 0, 9, 1.2); flash.position.set(0.9, 1.25, -1.6); scene.add(words, cabin, flash);

  let wipe = 0; const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  return {
    scene, glass: glassMat.uniforms, lights: { lamp, words, cabin, flash }, paddles, mirror,
    // what the pointer is on: { name, hint, payload, over }, where `over` is the word that lights up
    pick(ray, camera, screen) { const back = mirror.pick(ray); if (back) return back; const hits = ray.intersectObjects(controls, true).filter((x) => x.object.userData.control?.name !== "answer" || paddles[0].p.visible), h = hits.find((x) => x.object !== hit.deny && x.object !== hit.allow) ?? hits[0]; if (!h) return null; /* a ray also hits what is hidden; the room around a paddle must not cover the pane beside it */ if (h.object !== hit.touch) { const c = h.object.userData.control; return c && { ...c, over: c.name, ...(VERB[c.name] && grip(c.name, camera, screen)) }; } const i = parts.touchZone(h.uv); return { ...zones[i], over: names[i] }; },
    // A part in the hand: `pos` is a float between two notches, null lets it go back to what is set.
    hold({ name, pos, notch }) { if (pos === null) delete held[name]; else held[name] = { pos, notch }; },
    flick(action) { const i = zones.findIndex((z) => z.name === action); if (i >= 0) { press = names[i]; pressed = 0.35; } },
    power(v) { for (const m of displays) m.color.setScalar(1.05 * v); parts.setPower(v); },
    wipe(dt, fast) { const T = fast ? 1.1 : 3.4; glassMat.uniforms.uPeriod.value = T; const from = wipe * T; wipe = (wipe + dt / T) % 1; glassMat.uniforms.uWipe.value = wipe; const t = wipe * T, f = t < 0.42 ? t / 0.42 : t < 0.53 ? 1 : t < 0.95 ? (0.95 - t) / 0.42 : 0, a = Math.PI * (1 - (0.03 + 0.86 * f)); for (const w of wipers) { const p = (r) => onGlass(w.px + Math.cos(a) * r, Math.max(0.01, -0.06 + Math.sin(a) * r)); lay(w.arm, p(0.02), p(0.6)); lay(w.blade, p(0.16), p(0.95)); } return !dt ? null : t < from ? "out" : from < 0.53 && t >= 0.53 ? "back" : null; }, // which stroke starts now
    // choices from the agent; a current value it did not list is added, so the controls never point at a wrong name
    offer(choices, loadout) { const near = (l) => (l.length <= 5 ? l : l.filter((m, i) => i < 4 || m === l.at(-1))), list = (all, now, base) => { const l = [...new Set(all ?? base)]; /* an empty list means there is nothing to choose, only the current value */ if (now && !l.includes(now)) l.push(now); return l; }, next = { models: near(list(choices?.models?.map((m) => short(m.name)), short(loadout.model), DEFAULTS.models)), efforts: list(choices?.efforts, loadout.effort, DEFAULTS.efforts), modes: list(choices?.modes, loadout.mode, DEFAULTS.modes) }, own = (label) => choices?.models?.find((m) => short(m.name) === label)?.value ?? label; /* the agent wants its own name for a model */ values.mode = next.modes.map((v) => ({ value: v, label: v })); values.model = next.models.map((v) => ({ value: own(v), label: v })); values.effort = next.efforts.map((v) => ({ value: v, label: v })); if (JSON.stringify(next) === JSON.stringify(offer)) return; Object.assign(offer, next); },
    update(dt, state, view) {
      grip.now = (name) => (name === "model" ? short(state.loadout.model) : state.loadout[name]);
      clock += dt; if ((pressed -= dt) < 0) press = null; const n = offer.efforts.length; angle = held.effort ? turn(held.effort.pos, n) : damp(angle, turn(Math.max(0, offer.efforts.indexOf(state.loadout.effort)), n), 9, dt); node.knob.rotation.z = -angle;
      for (const k of ["mode", "model", "effort"]) parts.setLight(k, held[k] ? 1 : view.hover === k ? 0.5 : 0.14, dt);
      board.update(state, { now: clock, press, offer, held, ...view });
    },
  };
}
