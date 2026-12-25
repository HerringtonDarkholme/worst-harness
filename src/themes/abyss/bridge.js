import { fitted } from "../../engine/fit.js";
import * as THREE from "three";
import { readModel } from "../../engine/model.js";
import { loudness } from "../../engine/sound.js";
import { WARN } from "./depth.js";
import { createFaces, fit, short, diveAt } from "./faces.js";
import { createGauge, sweep as fathom, tell } from "./gauge.js";
import { createSonar } from "./sonar.js";
import shellData from "../../../assets/abyss/bridge/shell.glb";
import partsData from "../../../assets/abyss/bridge/parts.glb";
import seaUrl from "../../../assets/abyss/bridge/sea.webp";
import amberUrl from "../../../assets/abyss/bridge/amber.webp";
import litUrl from "../../../assets/abyss/bridge/lit.webp";
import envUrl from "../../../assets/abyss/bridge/env.webp";
import { yesNo } from "../../engine/front.js";

// The bridge. Its shapes and its light come from art/abyss/bridge (make.sh). The light was rendered from the pilot's seat in layers:
// what the sea throws in, what the amber lamps throw, and what each lit control shows. The layers are projected back on to the
// shapes, so the cabin looks as rendered, moves with the head, and follows the sea outside. Needles, dials and switches are live.
export const EYE = new THREE.Vector3(0, 1.27, 0.1); // the point the light was rendered from (plate.py)
const TAN = new THREE.Vector2(1.36, 0.76), RANGE = { sea: 4, amber: 8, lit: 2, env: 8 }, RAD = Math.PI / 180;
const DEFAULTS = { modes: ["Manual", "Plan", "Accept edits", "Auto"], models: ["Opus", "Sonnet", "Haiku"], efforts: ["low", "medium", "high", "xhigh", "max"] };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), cap = (s) => s && s[0].toUpperCase() + s.slice(1), pct = (v) => (v === null ? "--" : `${Math.round(v * 100)}%`);

// What each control does. `act` goes to the harness.
const CONTROLS = {
  btn_compact: ["rest", "Compact the conversation: the boat comes up for air"], btn_rewind: ["rewind", "Undo the last changes: the files go back to how they were before your last prompt"], btn_diff: ["diff", "Show the changes"], btn_plan: ["plan", "Plan first"], btn_tasks: ["tasks", "Show the tasks"], btn_usage: ["usage", "Show usage"], btn_log: ["log", "Logbook of creatures met"], btn_help: ["help", "What is here, and all shortcuts (?)"], headset: ["sound", "Sound"],
  btn_stop: ["interrupt", "Stop the agent (Escape)"], sw_fast: ["haste", "Fast mode"], dial_mode: ["mode", "Permission mode (Shift+Tab)"], dial_model: ["model", "Model (/model)"], lever_effort: ["effort", "Effort (/effort)"],
  gauge_oxygen: [null, "Depth"] /* the big dial was modelled as an oxygen gauge */, gauge_battery: [null, "Battery: 5-hour limit left"], gauge_reserve: [null, "Reserve: 7-day limit left"], gauge_thrust: [null, "Thrust: tokens per second"], screen_dive: [null, "The dive: the step in hand, helpers and background work"],
};
const PROJECT = `vec3 d = vW - uEye; vec2 at = d.xy / -d.z / uTan * .5 + .5; at.y = clamp(at.y, .002, .998); at.x = clamp(at.x, .002, .998);`;
const bytes = (b) => (b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), glb = (b) => readModel(bytes(b));
const picture = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };

export async function loadBridge() {
  const [shell, parts, sea, amber, lit, env] = await Promise.all([glb(shellData), glb(partsData), picture(seaUrl), picture(amberUrl), picture(litUrl), picture(envUrl)]); return { shell: shell.scene, parts: parts.scene, sea, amber, lit, env };
}

export function buildBridge(renderer, kit, gleam) { // gleam: lights outside that reach in, see front.js
  const scene = new THREE.Scene(), tex = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }, shared = { tSea: { value: tex(kit.sea) }, tAmber: { value: tex(kit.amber) }, tLit: { value: tex(kit.lit) }, uEye: { value: EYE }, uTan: { value: TAN }, uSea: { value: new THREE.Vector3() }, uAmber: { value: 0 }, uRipple: { value: 0 }, uTime: { value: 0 }, ...gleam };

  // ---- the projected light
  const projected = (o = {}) => new THREE.ShaderMaterial({ ...o, uniforms: { ...shared, uLit: { value: 0 } }, vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `
    varying vec3 vW; uniform sampler2D tSea, tAmber, tLit; uniform vec3 uEye, uSea; uniform vec2 uTan; uniform float uAmber, uLit, uRipple, uTime; uniform vec4 uGleamP[4]; uniform vec4 uGleamC[4];
    vec3 light(sampler2D t, vec2 at, float range){ vec3 c = texture2D(t, at).rgb; return c * c * range; }
    // light bent by the waves: two drifting nets of bright lines, sharpest where they cross
    float net(vec2 p, float t){ mat2 m = mat2(.8, -.6, .6, .8); float w = 1.; for (int i = 0; i < 3; i++) { p = m * p * 1.7 + vec2(t * .11, t * .07); vec2 q = p + sin(p.yx * 1.9 + t * .6) * .45; vec2 c = abs(fract(q) - .5); w = min(w, length(c) * 1.6 + abs(c.x - c.y) * .5); } return pow(clamp(1. - w, 0., 1.), 5.); }
    void main(){ ${PROJECT}
      vec3 s = light(tSea, at, ${RANGE.sea}.), n = normalize(cross(dFdx(vW), dFdy(vW)) + vec3(0., 1e-9, 0.)), g = vec3(0.), skin = dot(s, vec3(.6, 1.1, .7)) * vec3(1., .95, .9); for (int i = 0; i < 4; i++) { vec4 q = uGleamP[i]; if (q.w < .002) continue; vec3 l = q.xyz - vW; float d = length(l); g += uGleamC[i].rgb * q.w * (.18 + max(dot(n, l / d), 0.)) / (1.4 + d * d * uGleamC[i].w); } s *= uSea; { float m = max(s.r, max(s.g, s.b)), x = max(0., m - .55); s *= (min(m, .55) + x / (1. + x * 1.7)) / max(m, 1e-4); } // no surface may outshine the sea
      float up = smoothstep(.15, .85, n.y), wave = net(vW.xz * 2.6 + vW.y * .8, uTime) + .7 * net(vW.zx * 3.7 - 4., uTime * 1.3);
      vec3 c = s * (1. + uRipple * (wave * (.6 + 2.6 * up) - .12)) + light(tAmber, at, ${RANGE.amber}.) * uAmber + light(tLit, at, ${RANGE.lit}.) * uLit + skin * g * 1.6; gl_FragColor = vec4(c, 1.); }` });
  const metal = projected({ side: THREE.DoubleSide }), node = {}, glows = {}; kit.shell.updateMatrixWorld(true); kit.parts.updateMatrixWorld(true);
  for (const o of [...kit.shell.children]) { const name = o.name.replace(/^X_/, ""); o.material = name === "shell" ? metal : (glows[name] = projected({ side: THREE.DoubleSide })); node[name] = o; scene.add(o); }

  // ---- moving parts reflect a small picture of the room
  { const c = document.createElement("canvas"), W = (c.width = 256), H = (c.height = 128), g = c.getContext("2d"); g.drawImage(kit.env, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, f = new Float32Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + ((x + W / 4) % W)) * 4, j = ((H - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) f[j + k] = (p[i + k] / 255) ** 2 * RANGE.env; f[j + 3] = 1; }
    const t = new THREE.DataTexture(f, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const m = new THREE.PMREMGenerator(renderer); scene.environment = m.fromEquirectangular(t).texture; m.dispose(); t.dispose(); }
  for (const o of [...kit.parts.children]) { node[o.name] = o; scene.add(o); o.traverse((m) => { if (m.isMesh && /^(needle|sw|dial|lever|guard)_/.test(o.name)) { m.material.anisotropy = 0; m.material.roughness = Math.max(0.34, m.material.roughness); m.material.metalness *= 0.7; if (m.material.name === "engraving") { m.material.emissive.set(0xbfe6f5); m.material.emissiveIntensity = 0.7; } if (m.material.name === "guard") Object.assign(m.material, { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.08, metalness: 0 }); if (m.material.name === "needle") { m.material.emissive.set(0xff6a1c); m.material.emissiveIntensity = 0.55; } } }); }

  for (const o of kit.parts.children.concat(Object.values(node))) if (/^(label|screen|sonar)_/.test(o.name) && !o.userData.up) { o.userData.up = true; const t = o.geometry.attributes.uv; for (let i = 0; i < t.count; i++) t.setY(i, 1 - t.getY(i)); } // glTF counts v downwards, canvases upwards
  // The panel on the left is the mirror image of the one on the right, with a button where Stop is there. It is for help, and its label is that of Stop, seen in the mirror.
  if (node.label_stop) { const g = node.label_stop.geometry.clone().applyMatrix4(node.label_stop.matrixWorld), P = g.attributes.position, T = g.attributes.uv, I = g.index; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); T.setX(i, 1 - T.getX(i)); } for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } g.computeVertexNormals(); /* the button here is a little further out and stands higher: along the label, then up the panel */ const at = (k) => new THREE.Vector3().fromBufferAttribute(P, k), ends = [0, 1].map((x) => [0, 1].map((y) => { let best = 0; for (let k = 1; k < P.count; k++) if (Math.hypot(T.getX(k) - x, T.getY(k) - y) < Math.hypot(T.getX(best) - x, T.getY(best) - y)) best = k; return at(best); })), move = ends[1][0].clone().sub(ends[0][0]).setLength(-0.012).add(ends[0][1].clone().sub(ends[0][0]).setLength(0.013)); g.translate(move.x, move.y, move.z); const m = new THREE.Mesh(g); m.name = "label_help"; node.label_help = m; scene.add(m); }
  // ---- displays: the dive screen and the sonar are drawn live, with the room's reflection laid over them
  const reflect = (o) => { const m = new THREE.Mesh(o.geometry, projected({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.applyMatrix4(o.matrixWorld); m.renderOrder = 4; scene.add(m); };
  const board = createFaces({ dive: 2.08 }), screen = new THREE.MeshBasicMaterial({ map: board.faces.dive.map, color: 0 }), sonar = createSonar(); node.screen_dive.material = screen; node.sonar_dish.material = sonar.material; reflect(node.screen_dive); reflect(node.sonar_dish);
  const deep = createGauge({ needle: node.needle_oxygen }); let at = null; scene.add(deep.mesh);
  const labels = {}; for (const [name, o] of Object.entries(node)) if (name.startsWith("label_")) { const c = document.createElement("canvas"); c.width = 400; c.height = 80; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; o.material = new THREE.MeshBasicMaterial({ map, color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); o.renderOrder = 3; labels[name.slice(6)] = { g: c.getContext("2d"), map, material: o.material, text: null }; }
  const write = (name, s) => { const l = labels[name]; if (!l || l.text === s) return; l.text = s; const g = l.g; g.fillStyle = "#000"; g.fillRect(0, 0, 400, 80); g.textAlign = "center"; const px = fit(g, s, 500, 58, 384, 34), cutIn = g.createLinearGradient(0, 60 - px * 0.72, 0, 62); cutIn.addColorStop(0, "#8f8f8f"); cutIn.addColorStop(0.45, "#e2e2e2"); cutIn.addColorStop(1, "#fff"); g.fillStyle = cutIn; /* cut by a router: the upper edge lies in shade */ g.fillText(fitted(g, s, 390), 200, 61); l.map.needsUpdate = true; };

  const key = new THREE.DirectionalLight(0x8fd8ff, 0), fill = new THREE.HemisphereLight(0x5fb4e8, 0x1a120c, 0); key.position.set(0.6, 2.6, -3); scene.add(key, fill); // for the moving parts only
  // The lamp of the hand: it stands close to the dial or lever that is meant, above it and to the left, and grazes it. So the rim, the knurling and the pointer catch the light by themselves
  const lamp = new THREE.PointLight(0xffc48c, 0, 0.12, 2), OVER = new THREE.Vector3(-0.03, 0.05, -0.045), FRONT = new THREE.Vector3(-0.013, 0.03, 0.047) /* the lever: before its grip, on the side of the eye, for the grip is black and the dial beside it must stay dark */, BRIGHT = { lever_effort: 0.075, sw_fast: 0.3 }; /* small black parts need more of it than a dial of metal */ let lampAt = null, lampOn = 0; scene.add(lamp);

  // ---- turning things. Out of the panel is each part's local +Y here (Blender's +Z)
  const rest = {}, Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(); for (const n of Object.keys(node)) if (/^(needle|sw|dial|lever|guard)_/.test(n)) rest[n] = { q: node[n].quaternion.clone(), a: 0 }; const turn = (n, axis, to, k, dt) => { const r = rest[n]; if (!r) return; r.a = damp(r.a, to, k, dt); node[n].quaternion.copy(r.q).multiply(q.setFromAxisAngle(axis, r.a)); };

  // ---- parts that are moved by hand. `list` holds the values, `now` the one that is set, `angle(k)` how it stands at k (0 first .. 1 last)
  const tip = new THREE.Vector3(), HAND = {
    dial_mode: { kind: "turn", axis: Y, tip: [0, 0.027, -0.024], list: () => offer.modes.map((m) => ({ value: m, label: cap(m) })), now: (l) => cap(l.mode ?? ""), angle: (k) => (120 - 240 * k) * RAD, k: 10 },
    dial_model: { kind: "turn", axis: Y, tip: [0, 0.027, -0.024], list: () => offer.models, now: (l) => short(l.model ?? ""), angle: (k) => (120 - 240 * k) * RAD, k: 10 },
    lever_effort: { kind: "slide", axis: X, tip: [0, 0.08, 0], list: () => offer.efforts.map((e) => ({ value: e, label: cap(e) })), now: (l) => cap(l.effort ?? ""), angle: (k) => -Math.atan((-24 + 48 * k) * 0.0192), k: 12 },
    sw_fast: { kind: "slide", axis: X, tip: [0, 0.034, 0], list: () => [{ value: false, label: "Off" }, { value: true, label: "On" }], now: (l) => (l.haste ? "On" : "Off"), angle: (k) => (24 - 48 * k) * RAD, k: 22 },
  }, atOf = (h, l) => Math.max(0, h.list().findIndex((v) => v.label === h.now(l))), stand = (n, pos) => { const h = HAND[n], last = h.list().length - 1; return h.angle(last > 0 ? pos / last : 0); };
  let hand = null; for (const n of Object.keys(HAND)) node[n].traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.userData.dark = m.material.emissive.clone(); m.userData.shine = m.material.emissiveIntensity; } });
  // Where the grip of a part is on the screen, at this moment: project() gives client pixels. Null when there is nothing to choose from.
  const grip = (n, state, project) => {
    const h = HAND[n], values = h?.list(); if (!values || values.length < 2) return null; const o = node[n], q2 = new THREE.Quaternion(), spot = (pos) => project(tip.set(...h.tip).applyQuaternion(q2.copy(rest[n].q).multiply(q.setFromAxisAngle(h.axis, stand(n, pos)))).add(o.position)), last = values.length - 1, at = atOf(h, state.loadout); if (h.kind === "slide") return { kind: "slide", from: spot(0), to: spot(last), values, at };
    const center = project(tip.set(0, h.tip[1], 0).applyQuaternion(rest[n].q).add(o.position)); let sum = 0, was = null; for (let i = 0; i <= last * 6; i++) { const [x, y] = spot(i / 6), a = Math.atan2(y - center[1], x - center[0]); if (was !== null) sum += Math.atan2(Math.sin(a - was), Math.cos(a - was)); was = a; } return { kind: "turn", center, step: sum / last, values, at };
  };

  // ---- the pointer: each control answers within a sphere a little larger than itself
  const hit = {}; { const b = new THREE.Box3(), s = new THREE.Vector3(); for (const n of [...Object.keys(CONTROLS), "key_deny", "key_allow", "sonar_dish"]) if (node[n]) { b.setFromObject(node[n]); hit[n] = { at: b.getCenter(new THREE.Vector3()), r: Math.max(0.013, b.getSize(s).length() * 0.42) }; } { const s = hit.btn_stop; if (s) hit.btn_help = { at: s.at.clone().set(-s.at.x - 0.026, s.at.y, s.at.z - 0.014), r: 0.056 }; /* the button and its label */ } hit.headset = { at: new THREE.Vector3(0.769, 1.203, -0.822), r: 0.072 }; /* it hangs on the hull and is no part of its own */ for (let i = 1; i <= 8; i++) if (node[`lamp_${i}`]) { b.setFromObject(node[`lamp_${i}`]); hit[`lamp_${i}`] = { at: b.getCenter(new THREE.Vector3()), r: 0.02 }; } }
  const offer = { ...DEFAULTS, models: DEFAULTS.models.map((m) => ({ value: m, label: m })) }, level = {}, tint = new THREE.Vector3(); let press = null, pressed = 0, servers = [], power = 0;
  const waiting = (s) => !!yesNo(s);
  return {
    scene, sonar, node, hit,
    /** What a hand holds: { over, pos, label }, pos a float between notches; pos null lets go. */ hold(h) { hand = h.pos === null ? null : h; },
    pick(ray, state, project) {
      const flat = ray.intersectObjects([node.sonar_dish, node.screen_dive], false)[0]; if (flat?.object === node.sonar_dish) { const p = sonar.pick(state, flat.uv); return p ? { ...p, over: "sonar" } : { name: state.minions.size ? "agents" : null, cursor: state.minions.size ? "press" : undefined, over: "sonar", hint: state.minions.size ? `Subagents: ${state.minions.size} working. Click for the list` : "Sonar: subagents and background work around you" }; } if (flat) { const c = diveAt(1 - flat.uv.y, state); return { ...c, over: "screen", ...(c.name && { cursor: "press" }) }; }
      let best = null, near = 1; const c = new THREE.Vector3(); for (const [n, h] of Object.entries(hit)) { if (n === "sonar_dish" || n === "screen_dive") continue; const d = ray.ray.closestPointToPoint(h.at, c).distanceTo(h.at) / h.r; if (d < near) { near = d; best = n; } } if (!best) return null;
      if (best.startsWith("lamp_")) { const m = servers[best.slice(5) - 1]; return { name: null, over: best, hint: m ? `${m.name}: ${m.status} (/mcp)` : "No tool server here (/mcp)" }; }
      if (best.startsWith("key_")) { if (waiting(state) && !ray.intersectObject(node[best], true).length) return { name: null, over: null }; /* beside it: that answers nothing */ const choice = best.slice(4); return waiting(state) ? { name: "answer", payload: { choice }, over: best, slot: choice === "allow" ? 1 : 0, hint: choice === "allow" ? "Allow (right arrow)" : "Deny (left arrow)" } : { name: null, over: best, cursor: "off", hint: "Nothing to answer now" }; }
      if (best === "headset") return { name: "sound", over: best, hint: loudness.on ? `Sound: ${Math.round(loudness.level * 100)}%. Click for silence, /sound 40 for quieter` : "Sound is off. Click to turn it on" }; if (best === "gauge_oxygen") return { name: null, over: best, hint: tell(at, state) }; const [name, hint] = CONTROLS[best], g = project && grip(best, state, project); return g ? { name, hint: `${hint}: ${g.values[g.at].label.toLowerCase()}. Drag it, or click`, over: best, grip: g } : { name, hint, over: best };
    },
    flick(action) { press = Object.keys(CONTROLS).find((k) => CONTROLS[k][0] === action) ?? null; pressed = 0.35; },
    offer(choices, loadout) { const list = (all, now, base) => { const l = [...new Set(all ?? base)]; if (now && !l.includes(now)) l.push(now); return l; }, near = (l) => (l.length <= 5 ? l : l.filter((m, i) => i < 4 || m === l.at(-1))); Object.assign(offer, { models: near(list(choices?.models?.map((m) => short(m.name)), short(loadout.model), DEFAULTS.models)).map((label) => ({ label, value: choices?.models?.find((m) => short(m.name) === label)?.value ?? label })), efforts: list(choices?.efforts, loadout.effort, DEFAULTS.efforts), modes: list(choices?.modes, loadout.mode, DEFAULTS.modes) }); },
    // view: power 0..1, sea [r, g, b] light outside (1 = as rendered), rate, over, slot, again, status, warn, depth 0..1 or null: how deep the boat is, used: the share it stands for, warm 0..1: the lamps are glad
    update(dt, s, view) {
      if ((pressed -= dt) < 0) press = null; const now = (shared.uTime.value += dt), P = (power = view.power), ask = waiting(s), l = s.loadout; servers = s.mcp ?? [];
      tint.set(...view.sea); shared.uSea.value.copy(tint); shared.uAmber.value = 0.12 + 0.88 * P * (1 + 0.5 * (view.warm ?? 0)); shared.uRipple.value = view.ripple ?? 0.5; { const b = Math.min(1.4, (tint.x + tint.y + tint.z) / 3); key.intensity = 2.4 * b; fill.intensity = 0.5 + 0.8 * b; } scene.environmentIntensity = 0.25 + 0.75 * Math.min(1.4, (tint.x + tint.y + tint.z) / 3);
      const glow = (n, to) => { const m = glows[n]; if (m) m.uniforms.uLit.value = level[n] = damp(level[n] ?? 0, to * P, 12, dt); };
      for (const n of Object.keys(glows)) { const over = view.over === n, down = press === n; if (n.startsWith("btn_")) glow(n, n === "btn_stop" ? (s.working ? 1.6 : 0.15) * (over ? 2 : 1) : down ? 5 : over ? 2.4 : 0.8); else if (n.startsWith("key_")) { const mine = view.slot === (n === "key_allow" ? 1 : 0); glow(n, ask ? (mine || over ? 3.2 : 1.5 + Math.sin(now * 2.2) * 0.35) : 0.12); } else if (n.startsWith("gauge_")) glow(n, over ? 1.6 : 1.1); else { const m = servers[n.slice(5) - 1]; glow(n, !m ? 0.15 : m.status === "connected" ? 6 : m.status === "failed" ? 2 + 2 * Math.sin(now * 5) : 1.5); } }
      at = view.depth; deep.update(at, P); const left = view.used === null ? null : 1 - view.used, bat = s.known.mana ? s.mana : null, res = s.known.week ? s.week : null, sweep = (v) => (135 - 270 * Math.min(1, Math.max(0, v ?? 0)) * Math.min(1, P * 1.2)) * RAD;
      turn("needle_oxygen", Y, fathom((at ?? 0) * Math.min(1, P * 1.2)), 5, dt); turn("needle_battery", Y, sweep(bat), 4, dt); turn("needle_reserve", Y, sweep(res), 4, dt); turn("needle_thrust", Y, sweep(view.rate / 200) + Math.sin(now * 23) * 0.006 * Math.min(1, view.rate / 60), 6, dt);
      for (const [n, h] of Object.entries(HAND)) { const held = hand?.over === n; turn(n, h.axis, stand(n, held ? hand.pos : atOf(h, l)), held ? 45 : h.k, dt); const on = (level[`hand_${n}`] = damp(level[`hand_${n}`] ?? 0, (held ? 1 : view.over === n ? 0.35 : 0) * P, 12, dt)); node[n].traverse((m) => { if (m.isMesh) { const cut = m.material.name === "engraving"; m.material.emissive.copy(m.userData.dark); m.material.emissiveIntensity = m.userData.shine * (cut ? 1 + 2.6 * on : 1); } }); }
      { const meant = hand?.over ?? (HAND[view.over] ? view.over : null); if (meant !== lampAt && lampOn < 0.03) { lampAt = meant; if (meant) lamp.distance = meant === "lever_effort" ? 0.09 : meant === "sw_fast" ? 0.12 : 0.095 /* not as far as the next dial */; if (meant) lamp.position.copy(OVER).applyQuaternion(rest[meant].q).add(node[meant].position); } if (lampAt === "lever_effort") lamp.position.set(...HAND.lever_effort.tip).applyQuaternion(node.lever_effort.quaternion).add(node.lever_effort.position).add(FRONT); lampOn = damp(lampOn, meant && meant === lampAt ? (hand ? 1 : 0.7) * P : 0, meant === lampAt ? 12 : 22, dt); if (lampOn < 0.002) lampOn = 0; lamp.intensity = (BRIGHT[lampAt] ?? 0.05) * lampOn; } // it goes out before it stands at another one
      turn("guard_stop", X, s.working ? -105 * RAD : 0, 7, dt);
      write("oxygen", s.resting ? "Compacting" : `Context left ${pct(left)}`); write("battery", `Battery ${pct(bat)}`); write("reserve", `Reserve ${pct(res)}`); write("thrust", `${Math.round(view.rate)} tokens/s`); for (const n of ["compact", "rewind", "diff", "plan", "tasks", "usage", "log", "fast", "stop", "deny"]) write(n, n === "rewind" ? "Undo" : cap(n)); write("help", "? for help"); write("allow", view.again ? "Again" : "Allow"); const mine = (n) => (hand?.over === n ? hand.label : null); write("mode", mine("dial_mode") ?? (offer.modes.length || l.mode ? cap(l.mode ?? "--") : "Mode")); write("model", mine("dial_model") ?? (short(l.model) || "Model")); write("effort", mine("lever_effort") ?? (l.effort ? cap(l.effort) : "Effort"));
      for (const [n, k] of Object.entries(labels)) { const over = view.over?.endsWith(`_${n}`), held = hand?.over.endsWith(`_${n}`); k.material.color.setRGB(...(n === "oxygen" && at > WARN ? [1.15, 0.5, 0.36] : [0.62, 0.86, 0.95])).multiplyScalar((held ? 2.1 : over ? 1.5 : 0.75) * P); }
      screen.color.setScalar(0.95 * P); board.update(s, { ...view, offer }); sonar.update(dt, s, view.slot, P, view.blip ?? null);
    },
    dispose() { deep.dispose(); board.dispose(); sonar.dispose(); for (const l of Object.values(labels)) l.map.dispose(); for (const k of ["tSea", "tAmber", "tLit"]) shared[k].value.dispose(); scene.environment?.dispose(); },
  };
}
