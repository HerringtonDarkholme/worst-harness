import * as THREE from "three";
import { GLASS } from "./shaders.js";
import { createMirror } from "./mirror.js";
import { createFaces, segments } from "./faces.js";
import { poseOf } from "./lift.js";
import { createPanel } from "./panel.js";
import { createStrip } from "./strip.js";
import { short } from "../../engine/names.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// What the glass offers until the agent says otherwise (see `choices` in core.js).
const DEFAULTS = { models: ["Haiku", "Sonnet", "Opus"], efforts: ["low", "medium", "high", "xhigh", "max"], modes: ["Plan", "Manual", "Accept edits", "Auto"] };

export function buildInterior(env, tOut, tMirror, parts) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.42;
  const { node, face, hit } = parts; scene.add(parts.root);
  const controls = [], control = (mesh, name, hint, payload) => { mesh.traverse((o) => { o.userData.control = { name, hint, payload }; }); controls.push(mesh); return mesh; };

  // ---- glass
  const lerp = THREE.MathUtils.lerp, W = 40, H = 20, pos = [], uv = [], idx = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const u = i / W, v = j / H, b = 1 - (u * 2 - 1) ** 2; pos.push(lerp(lerp(-0.8, 1.51, u), lerp(-0.66, 1.38, u), v), lerp(0.93, 1.63, v), lerp(-0.96, -0.06, v) - b * 0.09); uv.push(u, v); if (i < W && j < H) { const k = j * (W + 1) + i; idx.push(k, k + 1, k + W + 1, k + 1, k + W + 2, k + W + 1); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const glassMat = new THREE.ShaderMaterial({ vertexShader: GLASS.vert, fragmentShader: GLASS.frag, side: THREE.DoubleSide, depthWrite: false, uniforms: { tOut: { value: tOut }, uTime: { value: 0 }, uWet: { value: 1 }, uSplash: { value: 0 }, uWipe: { value: 0 }, uPeriod: { value: 3.4 }, uAspect: { value: 2 }, uFlow: { value: 1 } } });
  // After everything solid, so that no rain is worked out where the dashboard and the pillars stand in front of it.
  const rims = [], rim = new THREE.Vector3(); for (let i = 0; i <= W; i++) rims.push(new THREE.Vector3().fromArray(pos, i * 3)); for (const x of [-0.82, 1.54]) for (let i = 0; i <= 40; i++) rims.push(new THREE.Vector3(x, 1.32 - 0.375, 0.02 + (i / 40 - 0.5) * 1.9)); // their lower edges
  { const m = new THREE.Mesh(gg, glassMat); m.renderOrder = 10; scene.add(m); } for (const x of [-0.82, 1.54]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.75), glassMat); m.position.set(x, 1.32, 0.02); m.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; m.renderOrder = 10; scene.add(m); }
  // The glass surface leans back, so the wipers move in its plane.
  const onGlass = (u, v) => { const x = u / 2, b = 1 - (x * 2 - 1) ** 2; return V(lerp(lerp(-0.8, 1.51, x), lerp(-0.66, 1.38, x), v), lerp(0.93, 1.63, v), lerp(-0.96, -0.06, v) - b * 0.09 - 0.012); };
  const inward = V(0, -0.79, 0.61), wipers = [0.42, 1.42].map((px, i) => ({ px, arm: node[`wiper_arm_${i}`], blade: node[`wiper_blade_${i}`] })), lay = (m, a, b) => parts.layWiper(m, a, b, inward);

  // ---- displays: drawn by faces.js, one canvas per glass face, in the shape of that face
  const board = createFaces(parts.aspect), displays = Object.entries(board.faces).map(([n, f]) => (face[n].material = parts.displayMaterial(f.map)));
  const offer = { ...DEFAULTS }, values = {}, held = {}; let press = null, pressed = 0, clock = 0, angle = 0; const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1), middle = (face.centre.material = parts.displayMaterial(blank, 0.006)); /* what it shows: screen.js. It has its own switch, see power */ controls.push(face.centre);
  const strip = createStrip(); face.touch.material = parts.displayMaterial(strip.map, 0.002); displays.push(face.touch.material); controls.push(hit.touch); let out = 0;
  control(hit.mode, "mode", "Permission mode (Shift+Tab)"); control(hit.model, "model", "Model (/model)"); control(hit.effort, "effort", "Effort (/effort)");
  const turn = (i, n) => (n < 2 ? 0 : (i - (n - 1) / 2) * Math.min(0.7, 3.8 / (n - 1)));

  // What a hand can do with a control: turn the knob, slide along a pane. Everything is given in client pixels, for the view of this moment.
  const VERB = { effort: "Turn", mode: "Slide", model: "Slide" }, at = (mesh, p, camera, [w, h]) => { mesh.localToWorld(p).project(camera); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
  const grip = (name, camera, screen) => {
    const list = values[name], n = list?.length ?? 0, now = grip.now(name), i = list?.findIndex((v) => v.label === now) ?? -1; if (n < 2) return { cursor: "off" }; if (i < 0) return null; const hint = `${VERB[name]} to set ${name}: ${now}`;
    if (name === "effort") return { hint, grip: { kind: "turn", center: at(node.knob, V(0, 0, 0.0165), camera, screen), step: turn(1, n) - turn(0, n), values: list, at: i } };
    const g = face[name].geometry; g.boundingBox ?? g.computeBoundingBox(); const { min, max } = g.boundingBox, [a, b] = segments(n), spot = (u) => at(face[name], V(lerp(min.x, max.x, u), lerp(min.y, max.y, 0.19), max.z), camera, screen); return { hint, grip: { kind: "slide", from: spot(a), to: spot(b), values: list, at: i } };
  };

  for (const n of ["deny", "allow"]) node[`paddle_${n}`].visible = false; // a request is rare: its answers are two words in the strip

  // Street light fell through the joints at the two ends of the lid and flashed there: nothing to see, only its shadow.
  { const dark = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const [x, y, z, w, d] of [[-0.105, 0.932, -0.51, 0.06, 0.16], [0.432, 0.975, -0.445, 0.05, 0.05]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, d), dark); m.position.set(x, y, z); m.castShadow = true; scene.add(m); } }
  // The right wall of the open bay, for the shadow only: a street lamp shone in there between the wing and the frame of the mode. And the lid sinks behind the sill: below it nothing covered the instruments.
  { const wall = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.12, 0.27), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); wall.position.set(0.452, 0.955, -0.565); wall.castShadow = true; scene.add(wall); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.17), new THREE.MeshBasicMaterial({ color: 0x030202 })); m.name = "cover"; m.position.set(0.175, 0.8165, -0.443); scene.add(m); }
  // At both ends of the lid one looked past the walls of the bay at the carbon behind them, a bright patch whenever a street lamp shone on it: the joints are closed.
  { const dark = new THREE.MeshBasicMaterial({ color: 0x030202 }); for (const [x, y, z, w, h, d] of [[0.4415, 0.93, -0.469, 0.022, 0.104, 0.022], [-0.107, 0.925, -0.474, 0.026, 0.1, 0.02]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark); m.position.set(x, y, z); m.castShadow = true; scene.add(m); } }

  // ---- mirror
  const mirror = createMirror(face.mirror, node.mirror, tMirror);

  // ---- light
  const lamp = new THREE.SpotLight(0xffa862, 0, 40, 0.42, 0.5, 1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.004; Object.assign(lamp.shadow.camera, { near: 8, far: 16 }); /* no lamp comes nearer than 9 m. With 2 the bias was 10 cm for a lamp 19 m away: what stood nearer than that before a surface gave it no shadow, and the open bay flashed */ lamp.target.position.set(0.35, 0.9, -0.35); scene.add(lamp, lamp.target); parts.shadowed(lamp, scene);
  const words = new THREE.PointLight(0xffd8ac, 0, 2.6, 1.6); words.position.set(-0.2, 1.24, -0.66); const cabin = new THREE.PointLight(0xffc79a, 0.05, 3, 1.4); cabin.position.set(0.5, 1.5, 0.25); const bulb = new THREE.PointLight(0xff8840, 0, 9, 1.2), flash = { intensity: 0, color: new THREE.Color(0xff8840) }; scene.add(words, cabin, bulb);

  // Every light is paid for by every pixel in here, so two that are never needed together are one lamp: the flash of a blast in front of the car, which is dark nearly always, and in between what the screen throws on the dash and the strip; that one stands higher than its glass, so that no pane shows it as a dot.
  const shine = { intensity: 0, color: new THREE.Color() }, glow = () => { const far = flash.intensity > 0.02, from = far ? flash : shine; bulb.intensity = from.intensity; bulb.color.copy(from.color); if (far) bulb.position.set(0.9, 1.25, -1.6); else bulb.position.set(0.171, 1.128, -0.335); bulb.distance = far ? 9 : 0.7; bulb.decay = far ? 1.2 : 1.5; };
  let cover = null; node.screen.traverse((o) => { if (o.material?.name === "glass") cover = o.material = o.material.clone(); }); // the dark pane shows the cabin while it moves; once it is lit it must not
  node.lid.traverse((o) => { if (o.material?.name === "leather") { o.material = parts.material.lid = o.material.clone(); o.material.color.multiplyScalar(2.6); o.material.aoMapIntensity = 0.35; } }); // the hide on the lid lies under the wing and gets little light
  const panel = createPanel(parts, control); // the instruments in the lid
  const corners = (o) => (o.userData.corners ??= (() => { const { position: P, uv: T } = o.geometry.attributes; return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { let best = 0, far = 9; for (let i = 0; i < P.count; i++) { const d = Math.hypot(T.getX(i) - u, T.getY(i) - v); if (d < far) { far = d; best = i; } } return V(0, 0, 0).fromBufferAttribute(P, best); }); })()); // of a face, by its picture: lower left, lower right, upper left, upper right
  // The wipers fade where the words stand, so that nothing dark ever goes through a line that is read; beside and below the words they are whole.
  const wordy = { value: new THREE.Vector4(2, 2, 2, 2) }; for (const w of wipers) for (const o of [w.arm, w.blade]) o.traverse((m) => { if (!m.isMesh) return; m.material = m.material.clone(); m.material.transparent = true; m.material.onBeforeCompile = (s) => { s.uniforms.uWords = wordy; s.vertexShader = s.vertexShader.replace("void main() {", "varying vec4 vAt;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = gl_Position;"); s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec4 vAt; uniform vec4 uWords;\nvoid main() {").replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ vec2 q = vAt.xy / vAt.w; vec2 i = smoothstep(uWords.xy - vec2(.12, .10), uWords.xy, q) * (1. - smoothstep(uWords.zw, uWords.zw + vec2(.12, .10), q)); gl_FragColor.a *= 1. - i.x * i.y; }"); }; m.material.customProgramCacheKey = () => "wiper"; });
  let wipe = 0, last = 6.5; const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  return {
    /** The lowest place in the window where a pane can be seen, 0 at the bottom and 1 at the top. */ sill(camera) { let low = 1; for (const q of rims) { rim.copy(q).applyMatrix4(camera.matrixWorldInverse); if (rim.z > -camera.near) continue; rim.applyMatrix4(camera.projectionMatrix); if (Math.abs(rim.x) < 1.15) low = Math.min(low, rim.y * 0.5 + 0.5); } return low; },
    panel, scene, shine, glass: glassMat.uniforms, wordy: wordy.value, lights: { lamp, words, cabin, flash }, mirror,
    // what the pointer is on: { name, hint, payload, over }, where `over` is the word that lights up
    pick(ray, camera, screen) { const back = mirror.pick(ray); if (back) return back; const hits = ray.intersectObjects(controls, true).filter((x) => (x.object === face.centre ? out > 0.95 : typeof x.object.userData.control?.hint !== "function" || panel.live(x.object.userData.control.name))), h = hits[0]; if (!h) return null; if (h.object === face.centre && out > 0.95) return { name: "screen", uv: h.uv.clone() }; if (h.object !== hit.touch) { const c = h.object.userData.control; return c && { ...c, ...(typeof c.hint === "function" && { hint: c.hint(), payload: c.payload(), cursor: "press" }), over: c.name, ...(VERB[c.name] && grip(c.name, camera, screen)) }; } return strip.pick(h.uv.x); },
    // A part in the hand: `pos` is a float between two notches, null lets it go back to what is set.
    hold({ name, pos, notch }) { if (pos === null) delete held[name]; else held[name] = { pos, notch }; },
    flick(action, choice) { const z = strip.zones.find((q) => q.name === action && (!choice || q.over === choice) && !q.over.startsWith("strip ")); if (z) { press = z.over; pressed = 0.35; } },
    /** The picture of the screen in the middle, and how large a face is seen: [width, height] in client pixels, and whether any of it is in sight. */
    screen(map) { middle.map = map; }, seen(name, camera, [w, h]) { const q = corners(face[name]).map((p) => at(face[name], p.clone(), camera, [w, h])), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); return { w: (len(q[0], q[1]) + len(q[2], q[3])) / 2, h: (len(q[0], q[2]) + len(q[1], q[3])) / 2, corners: q, on: q.some(([x, y]) => x > 0 && x < w && y > 0 && y < h) }; },
    /** How large it will be seen when it stands: asked while it is still on its way, so that its picture is right from the first moment. */
    seat(camera, view) { const { screen } = node, p = poseOf(1), was = [screen.position.clone(), screen.rotation.clone()]; screen.position.set(...p.pos); screen.rotation.set(p.tilt, p.turn, 0, "YXZ"); screen.updateMatrixWorld(true); const q = this.seen("centre", camera, view); screen.position.copy(was[0]); screen.rotation.copy(was[1]); screen.updateMatrixWorld(true); return q; },
    /** The screen on its way: 0 it lies behind its lid, 1 it stands; lit: its light, picture: how bright the picture itself is. Its light falls on the dash only when it is on. */
    lift(k, lit, picture = lit) { out = k; const p = poseOf(k); node.screen.position.set(...p.pos); node.screen.rotation.set(p.tilt, p.turn, 0, "YXZ"); node.lid.position.y = p.lid; node.screen.visible = k > 0.001; middle.color.setScalar(1.05 * picture); shine.intensity = 0.012 * lit + 0.055 * (1 - lit); shine.color.setRGB(1 - 0.42 * lit, 0.62 + 0.05 * lit, 0.34 + 0.48 * lit); /* the screen's light while it is on, else the small map light over the lid */ if (cover) cover.envMapIntensity = 1 + 7 * (1 - lit); }, strip,
    power(v) { for (const m of displays) m.color.setScalar(1.05 * v); parts.setPower(v); panel.power(v); },
    wipe(dt, fast) { const T = fast ? 1.1 : 6.5; const from = wipe; wipe += dt; if (wipe >= T) { last = wipe; wipe = 0; } const P = Math.max(last, wipe + 0.01); glassMat.uniforms.uPeriod.value = P; glassMat.uniforms.uWipe.value = wipe / P; const t = wipe, f = t < 0.42 ? t / 0.42 : t < 0.53 ? 1 : t < 0.95 ? (0.95 - t) / 0.42 : 0, a = Math.PI * (1 - (0.03 + 0.86 * f)); for (const w of wipers) { const p = (r) => onGlass(w.px + Math.cos(a) * r, Math.max(0.01, -0.06 + Math.sin(a) * r)); lay(w.arm, p(0.02), p(0.6)); lay(w.blade, p(0.16), p(0.95)); } return !dt ? null : t < from ? "out" : from < 0.53 && t >= 0.53 ? "back" : null; }, // which stroke starts now
    // choices from the agent; a current value it did not list is added, so the controls never point at a wrong name
    offer(choices, loadout) { const near = (l) => (l.length <= 5 ? l : l.filter((m, i) => i < 4 || m === l.at(-1))), list = (all, now, base) => { const l = [...new Set(all ?? base)]; /* an empty list means there is nothing to choose, only the current value */ if (now && !l.includes(now)) l.push(now); return l; }, next = { models: near(list(choices?.models?.map((m) => short(m.name)), short(loadout.model), DEFAULTS.models)), efforts: list(choices?.efforts, loadout.effort, DEFAULTS.efforts), modes: list(choices?.modes, loadout.mode, DEFAULTS.modes) }, own = (label) => choices?.models?.find((m) => short(m.name) === label)?.value ?? label; /* the agent wants its own name for a model */ values.mode = next.modes.map((v) => ({ value: v, label: v })); values.model = next.models.map((v) => ({ value: own(v), label: v })); values.effort = next.efforts.map((v) => ({ value: v, label: v })); if (JSON.stringify(next) === JSON.stringify(offer)) return; Object.assign(offer, next); },
    update(dt, state, view) {
      glow(); panel.update(dt, state, view);
      grip.now = (name) => (name === "model" ? short(state.loadout.model) : state.loadout[name]);
      clock += dt; if ((pressed -= dt) < 0) press = null; const n = offer.efforts.length; angle = held.effort ? turn(held.effort.pos, n) : damp(angle, turn(Math.max(0, offer.efforts.indexOf(state.loadout.effort)), n), 9, dt); node.knob.rotation.z = -angle;
      for (const k of ["mode", "model", "effort"]) parts.setLight(k, held[k] ? 1 : view.hover === k ? 0.5 : 0.14, dt);
      strip.update({ state, press, ...view }); board.update(state, { now: clock, offer, held, ...view });
    },
  };
}
