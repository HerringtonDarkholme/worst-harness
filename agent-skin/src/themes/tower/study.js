// The study at the top of the tower: loads what art/tower/bake made, lays the light on the shapes, and hands out every part that can move.
//
//   const study = createStudy({ renderer });  study.resize(w, h);  each frame: study.update(dt); study.render();
//   study.light.candle = 0.4        strength of a kind of light: cold candle hearth flames brazier gem mana, 1 as painted
//   study.node("btn_stop")          any part as an Object3D: move it freely, what lies behind it is painted too
//   study.set.candle(0.6)           the parts that need more than a turn: see SET below
//   study.world                     the valley outside: see world.js
import * as THREE from "three";
import { createPace } from "../../engine/film.js";
import { createGaze } from "../../engine/gaze.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createBrazier, createFlames, createMana, gemMaterial, waterMaterial } from "./fire.js";
import { at, createFinish, createLight, EYE, flicker, LAYERS } from "./light.js";
import { createWorld } from "./world.js";
import plates from "../../../assets/tower/plates.json";
import places from "../../../assets/tower/world.json";
import shellData from "../../../assets/tower/shell.glb";
import partsData from "../../../assets/tower/parts.glb";
import cold from "../../../assets/tower/cold.webp";
import candle from "../../../assets/tower/candle.webp";
import hearth from "../../../assets/tower/hearth.webp";
import flames from "../../../assets/tower/flames.webp";
import brazier from "../../../assets/tower/brazier.webp";
import gem from "../../../assets/tower/gem.webp";
import mana from "../../../assets/tower/mana.webp";
import tint from "../../../assets/tower/tint.webp";
import env from "../../../assets/tower/env.webp";
import lut from "../../../assets/tower/lut.webp";
import haze from "../../../assets/tower/valley-haze.webp";
import moon from "../../../assets/tower/valley-moon.webp";
import fire from "../../../assets/tower/valley-fire.webp";
import form from "../../../assets/tower/valley-form.webp";

const RAD = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const bytes = (b) => (b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const picture = async (url) => createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); // decoded beside the main thread
async function load() {
  await MeshoptDecoder.ready; const pics = { cold, candle, hearth, flames, brazier, gem, mana, tint, env, lut, haze, moon, fire, form }, glb = (b) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes(b), "");
  const [shell, parts, ...images] = await Promise.all([glb(shellData), glb(partsData), ...Object.values(pics).map(picture)]); return { plates, places, shell: shell.scene, parts: parts.scene, ...Object.fromEntries(Object.keys(pics).map((k, i) => [k, images[i]])) };
}
const kit = await load(); // read before the first frame, as in the other themes
kit.shell.traverse((o) => { if (/^X_(page|parchment)$/.test(o.name)) { const t = o.geometry.attributes.uv; for (let i = 0; i < t.count; i++) t.setY(i, 1 - t.getY(i)); } }); // glTF counts v downwards, canvases upwards

/** What a small piece of metal mirrors, from the picture of the room. */
function mirror(renderer, img) {
  const W = 256, H = 128, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, f = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + ((x + W / 4) % W)) * 4, j = ((H - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) f[j + k] = (p[i + k] / 255) ** 3 * 8; f[j + 3] = 1; }
  const t = new THREE.DataTexture(f, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const m = new THREE.PMREMGenerator(renderer), out = m.fromEquirectangular(t).texture; m.dispose(); t.dispose(); return out;
}

export function createStudy({ renderer, weave = null, still: steady = false } = {}) { // still: for people who asked for less motion
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the finish does both
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55.4, 16 / 9, 0.05, 4000), light = createLight(kit), finish = createFinish(renderer, kit.lut), node = {}, rest = {}, mats = {};
  const envTex = new THREE.Texture(kit.env); Object.assign(envTex, { colorSpace: THREE.NoColorSpace, flipY: false, generateMipmaps: false, minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, needsUpdate: true });
  const tidy = (s) => s.replace(/^X_/, ""), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const add = (name, o) => { node[name] = o; o.updateWorldMatrix(true, false); rest[name] = { m: o.matrixWorld.clone(), p: o.position.clone(), q: o.quaternion.clone() }; };

  // ---- everything that wears painted light
  const KIND = { candle: "candle", ring_mode: "dial", cat: "cat", page: "ink", parchment: "ink", bellows_lung: "lung", flask_large_glass: "glass", flask_small_glass: "glass", glass_fast_bulb: "glass" };
  for (const o of [...kit.shell.clone().children]) { // copies: the theme may be started more than once
    const name = tidy(o.name), kind = KIND[name] ?? "plain", more = kind === "ink" ? { tInk: { value: blank }, uFresh: { value: V(0, 0, 0) }, uRead: { value: 0 } } : kind === "candle" ? { uBurn: { value: 0 } } : kind === "cat" ? { uBreath: { value: V(0, 0, 0) }, uStir: { value: V(0, 0, 0) } } : kind === "lung" ? { uOpen: { value: 0 } } : {};
    scene.add(o); add(name, o);
    if (kind === "dial") { const pose = (k) => ({ ...light.spot(`ring_mode@${k}`) }), a = pose(0), b = pose(1); Object.assign(more, { uPose: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uAtB: b.uAt, uBoxB: b.uBox, uTurn: { value: 0 } }); o.material = light.material("dial", "ring_mode@0", rest[name].m, { ...more, ...a }); }
    else o.material = light.material(kind, name, rest[name].m, more);
    if (kind === "glass") o.renderOrder = 3;
    mats[name] = o.material; o.frustumCulled = name !== "room" && kind !== "candle";
  }

  // ---- what is lit here: the knights, the gem, the water, the elixir
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMap: mirror(renderer, kit.env), envMapIntensity: 4.6, color: new THREE.Color(1.18, 1, 0.84), side: THREE.DoubleSide }); // uv carries metal and roughness
  steel.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vMR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMR=uv;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vMR;").replace("#include <roughnessmap_fragment>", "float roughnessFactor=1.-vMR.y;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vMR.x;"); };
  const parts = {}; kit.parts.clone().traverse((o) => { if (o.name) parts[tidy(o.name)] = o; }); const knights = [], dark = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, map: (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "#2a2422"); r.addColorStop(0.45, "#6a625e"); r.addColorStop(1, "#fff"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
  const shade = (parent, w, d, y = 0.0006) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), dark); m.position.y = y; m.renderOrder = 1; parent.add(m); return m; };
  for (let i = 1; i <= 6; i++) {
    const root = parts[`minion_${i}`]; scene.add(root); const k = { root, eyes: 0.5 }; for (const [key, n] of [["body", "body"], ["head", "head"], ["armL", "arm_l"], ["armR", "arm_r"], ["legL", "leg_l"], ["legR", "leg_r"], ["ember", "eyes"]]) { const o = parts[`${n}_${i}`]; if (!o) continue; k[key] = o; add(`${n}_${i}`, o); o.material = key === "ember" ? new THREE.MeshBasicMaterial({ color: 0 }) : steel; }
    k.shadow = shade(root, 0.05, 0.045); add(`minion_${i}`, root); knights.push(k);
  }
  const jewel = parts.gem; jewel.material = gemMaterial(envTex); scene.add(jewel); add("gem", jewel); jewel.material.uniforms.uCentre.value.copy(new THREE.Box3().setFromObject(jewel).getCenter(V(0, 0, 0)));
  const water = parts.bowl_water; water.material = waterMaterial(envTex); scene.add(water); add("bowl_water", water); water.material.uniforms.uCentre.value.copy(water.getWorldPosition(V(0, 0, 0)));
  const elixir = { large: createMana(places.flasks.large, envTex), small: createMana(places.flasks.small, envTex) }; for (const [k, e] of Object.entries(elixir)) { scene.add(e.mesh); add(`mana_${k}`, e.mesh); }

  // ---- fire
  const anchor = (parent, p) => { const o = new THREE.Object3D(); scene.add(o); o.position.copy(p); o.updateMatrixWorld(); if (parent) parent.attach(o); return o; }, tip = anchor(null, V(0.194, 0.926, -0.902));
  const wick = { candle: { at: V(-0.7504, 1.111, -1.1608), power: 1, tall: 0.066, wide: 0.0088, lean: 0.05 }, sconce_1: { at: V(-2.085, 1.996, -2.42), power: 1, tall: 0.062, wide: 0.0076 }, sconce_2: { at: V(2.085, 1.996, -2.42), power: 1, tall: 0.062, wide: 0.0076 }, lamp: { at: anchor(node.hanging_lamp, V(-1.4, 1.887, -2.2)), power: 1, tall: 0.062, wide: 0.0076 }, quill: { at: tip, power: 1, tall: 0.02, wide: 0.0038, lean: -0.1 } };
  const burning = createFlames(Object.values(wick)), pan = createBrazier(V(0.948, 0.931, -1.195)); scene.add(burning.mesh, pan.group);

  // ---- things that hang together: the hourglass turns as one, coins lie in the pan
  const group = (name, p, names) => { const g = new THREE.Group(); g.position.copy(p); scene.add(g); g.updateMatrixWorld(); for (const n of names) if (node[n]) g.attach(node[n]); node[name] = g; rest[name] = { m: g.matrixWorld.clone(), p: p.clone(), q: g.quaternion.clone() }; return g; };
  const hour = group("hourglass", V(-0.462, 0.903, -1.122), ["glass_fast", "glass_fast_bulb", "sand_low", "sand_fall", "sand_top"]), coins = [1, 2, 3, 4, 5].map((i) => node[`coin_${i}`]).filter(Boolean); for (const c of coins) node.scale_pan_r.attach(c); const post = [1, 2, 3, 4].map((i) => node[`letter_${i}`]).filter(Boolean); for (const l of post) l.userData.y = l.position.y;
  const heap = (o, foot, k) => { o.userData.y ??= o.position.y; o.scale.setScalar(k); o.position.y = o.userData.y + foot * (1 - k); }; // sand grows from the neck, or from the floor of the glass
  // a cut-out remembers its place at rest by its matrix, so what is attached to a group keeps its picture
  const lay = [1, 2, 3, 4, 5].map((i) => node[`nail_${i}`]).filter(Boolean).map((o) => ({ o, y: o.position.y, p: o.position.clone(), fall: 0, v: 0 })); for (const { o } of lay) o.material.uniforms.uHeat.value.set(0.55, 0.30, 0.13); // the wax behind them glows

  // ---- the leaf of the book that turns
  const L = places.leaf, W1 = L.nu + 1, leafN = W1 * (L.nv + 1), right = L.right.map(at), left = L.left.map(at), leaf = (() => { const g = new THREE.BufferGeometry(), flat = (l) => new THREE.BufferAttribute(new Float32Array(l.flatMap((p) => [p.x, p.y, p.z])), 3), idx = []; for (let j = 0; j < L.nv; j++) for (let i = 0; i < L.nu; i++) { const a = j * W1 + i; idx.push(a, a + 1, a + W1 + 1, a, a + W1 + 1, a + W1); } g.setAttribute("position", flat(right)); g.setAttribute("aRight", flat(right)); g.setAttribute("aLeft", flat(left)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, light.material("leaf", "room", null)); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
  let turning = null; const bend = (t) => { const p = leaf.geometry.attributes.position, a = V(0, 0, 0); for (let j = 0; j <= L.nv; j++) { const root = right[j * W1]; for (let i = 0; i <= L.nu; i++) { const n = j * W1 + i, q = i / L.nu, r = right[n], l = left[n], rr = Math.hypot(r.x - root.x, r.y - root.y), rl = Math.hypot(l.x - root.x, l.y - root.y), ar = Math.atan2(r.y - root.y, r.x - root.x), al = Math.atan2(l.y - root.y, l.x - root.x), al2 = al < 0 ? al + Math.PI * 2 : al, k = clamp(t * 1.45 - 0.45 * (q * 0.75 + (1 - j / L.nv) * -0.15)), e = k * k * (3 - 2 * k), b = ar + (al2 - ar) * e, d = rr + (rl - rr) * e; a.set(root.x + Math.cos(b) * d, root.y + Math.sin(b) * d + 0.0006, r.z + (l.z - r.z) * e); p.setXYZ(n, a.x, a.y, a.z); } } p.needsUpdate = true; leaf.geometry.computeVertexNormals(); };
  /** The point of the right page at u, v (0..1, as in its UV). */
  const onPage = (u, v, out = V(0, 0, 0)) => { const x = clamp(u) * L.nu, y = clamp(v) * L.nv, i = Math.min(L.nu - 1, x | 0), j = Math.min(L.nv - 1, y | 0), p = (a, b) => right[b * W1 + a]; out.copy(p(i, j)).lerp(p(i + 1, j), x - i); const c = p(i, j + 1).clone().lerp(p(i + 1, j + 1), x - i); return out.lerp(c, y - j); };

  // ---- the state of the parts, and how they get there
  const S = { idol: 0, idolTo: 0, burn: 0, burnTo: 0, dial: 0, dialTo: 0, flip: 0, flipTo: 0, sand: 0.6, scale: 7, scaleTo: 7, gem: 1, gemTo: 1, gemMix: 0, gemMixTo: 0, bowl: 0, bowlTo: 0, bowlMore: 0, brazier: 1, brazierTo: 1, pump: 0, pumpPhase: 0, pumpRate: 0, quill: [0.72, 0.44], quillTo: [0.72, 0.44], write: 0, writeTo: 0, aside: 0, asideTo: 0, lift: 0, mana: { large: places.flasks.large.rest, small: places.flasks.small.rest }, tilt: { large: [0, 0], small: [0, 0] }, letters: post.length, coins: coins.length }, tone = new THREE.Color(1, 0.36, 0.07), toneTo = tone.clone(), swings = new Map(), presses = new Map(), heats = new Map(), Q = new THREE.Quaternion(), P0 = V(0, 0, 0);
  const user = Object.fromEntries(LAYERS.map((l) => [l, 1]));
  const set = {
    /** Context left, 0..1: the candle burns down, its flame, light and glow with it; nails drop as the wax below them goes. */ candle(k, now = false) { S.burnTo = (1 - clamp(k)) * 0.185; if (now) S.burn = S.burnTo; },
    /** "large" or "small", 0..1. */ mana(name, k) { S.mana[name] = clamp(k); },
    /** Where the quill writes on the page (u, v as in its UV) and how hard, 0..1: its flame grows with it. */ quill(u, v, write = 0, aside = 0) { S.quillTo = [u, v]; S.writeTo = write; S.asideTo = aside; },
    /** 1 turns a leaf to the left (forwards), -1 back. */ page(way = 1) { turning = { t: 0, way }; leaf.visible = true; bend(way > 0 ? 0 : 1); },
    /** The ring dial: any notch, whole numbers; it turns 72 degrees for each. */ dial(n) { S.dialTo = n; },
    /** Tips the hourglass over. */ hourglass() { if (Math.abs(S.flipTo - S.flip) < 0.01) S.flipTo += 1; },
    /** -1..1: which pan hangs lower (1 the coins). */ scale(k) { S.scaleTo = clamp(k, -1, 1) * 11; }, /** 0..5 coins in the pan. */ coins(n) { S.coins = n; },
    /** 0..4 letters under the stone. */ letters(n) { S.letters = n; },
    /** The fire: 0 embers, 1 as painted, 2 roaring. rate: strokes of the bellows a second. */ brazier(k, rate = S.pumpRate) { S.brazierTo = k; S.pumpRate = rate; },
    /** The gem: strength, and a colour (null: the ember it was painted with). */ gem(power = 1, color = null) { S.gemTo = power; S.gemMixTo = color ? 1 : 0; if (color) toneTo.set(color); else toneTo.setRGB(1, 0.36, 0.07); },
    /** The scrying bowl, 0 asleep .. 1 awake. */ bowl(k, more = 0) { S.bowlTo = k; S.bowlMore = more; },
    /** The idol on the sill: 1 up from under the snow, 0 below it. */ idol(k, now = false) { S.idolTo = k; if (now) S.idol = k; },
    /** The cat: lifts its head, stretches, 0..1, and the tremble of its purr, -1..1. */ stir(head, stretch, purr) { mats.cat.uniforms.uStir.value.set(head, stretch, purr); },
    /** Pushes a button or a seal down, and lets go. */ press(name) { presses.set(name, 0.0001); },
    /** Warms any painted part from within: a colour (or [r, g, b] in linear light), or null. */ heat(name, color, k = 1) { const c = heats.get(name) ?? new THREE.Color(); heats.set(name, c); if (!color) c.setRGB(0, 0, 0); else if (Array.isArray(color)) c.setRGB(...color).multiplyScalar(k); else c.set(color).multiplyScalar(k); },
    /** Sets something swinging: a key, the bell, the hanging lamp, a flask's elixir. */ swing(name, push = 1) { if (elixir[name]) { S.tilt[name][1] += push * 1.6; return; } const s = swings.get(name) ?? { a: 0, v: 0 }; s.v += push * 3; swings.set(name, s); },
    /** More light on a leaf, so that words on it are easy to read. */ read(name, k) { mats[name].uniforms.uRead.value = k; },
    /** Ink on the page or the parchment: a texture (colour, cover), and how brightly it still burns [r, g, b]. */ ink(name, texture, fresh = null) { const u = mats[name].uniforms; u.tInk.value = texture ?? blank; if (fresh) u.uFresh.value.fromArray(fresh); else u.uFresh.value.set(0, 0, 0); },
    /** A knight's walk: phase in steps, amount 0..1. The scholar (4) glides: he has no legs under his robe. */ stride(i, phase, amount = 1) { const k = knights[i - 1], s = Math.sin(phase * Math.PI) * amount, turn = (o, name, axis, a) => o && o.quaternion.copy(rest[name].q0 ??= o.quaternion.clone()).multiply(Q.setFromAxisAngle(axis, a)); turn(k.legL, `leg_l_${i}`, X, s * 0.55); turn(k.legR, `leg_r_${i}`, X, -s * 0.55); turn(k.armL, `arm_l_${i}`, X, -s * 0.22); turn(k.armR, `arm_r_${i}`, X, s * 0.12); const b = k.body, r = (rest[`body_${i}`].y0 ??= b.position.y); b.position.y = r + (k.legL ? Math.abs(Math.cos(phase * Math.PI)) * 0.0014 : Math.sin(phase * 2) * 0.0006 + 0.0006) * amount; },
  };
  const freq = { btn_stop: [9, 2.2, Z, 0.35], hanging_lamp: [3.1, 0.25, Z, 0.05] }; // speed, how soon it rests, axis, how far a push goes
  const world = createWorld({ renderer, kit, light, weave }); scene.add(world.group);

  // ---- the eye
  let now = 0, width = 1, height = 1; const gaze = createGaze({ still: steady }), head = gaze.head, shake = { k: 0 }; let rock = 0;
  const pace = createPace(() => resize(), { most: 6.2e6, top: 2 }); const resize = (w = width, h = height, ratio = pace.ratio(w, h)) => { width = w; height = h; const a = w / h, tall = clamp(a < 1.777 ? 0.9325 / a : 0.525, 0.3, Math.min(0.72, 1.31 / a)); /* the room is painted to 1.36 across and .76 up */ renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); finish.film.setSize(Math.round(w * ratio), Math.round(h * ratio)); camera.aspect = a; camera.fov = (Math.atan(tall) * 360) / Math.PI; camera.updateProjectionMatrix(); world.resize(h * ratio, camera); };
  const still = V(0, 0, 0);
  const update = (dt) => {
    now += dt; const sway = steady ? 0 : 1; gaze.update(dt); rock += dt * head.go; shake.k = damp(shake.k, 0, 3, dt);
    camera.position.set(EYE.x + head.x * 0.03 + Math.sin(rock * 0.29) * 0.003 * sway, EYE.y + head.y * 0.012 + Math.sin(rock * 0.41) * 0.002 * sway + shake.k * Math.sin(now * 47) * 0.006, EYE.z); camera.rotation.set(head.y * 0.010 + Math.sin(rock * 0.37) * 0.0012 * sway, -head.x * 0.018 + Math.sin(rock * 0.23) * 0.0015 * sway, shake.k * Math.sin(now * 39) * 0.004); camera.updateMatrixWorld();

    // candle
    S.burn = damp(S.burn, S.burnTo, 1.4, dt); mats.candle.uniforms.uBurn.value = S.burn; wick.candle.at.y = 1.111 - S.burn;
    for (const n of lay) { const gone = 0.8765 + 0.236 - S.burn < n.y + 0.012; if (gone && !n.fall) n.fall = 0.0001; else if (!gone && n.fall) { n.fall = 0; n.v = 0; n.o.position.copy(n.p); n.o.rotation.z = 0; } if (n.fall && n.fall < 9) { n.v -= 9.8 * dt * 0.6; n.fall += dt; n.o.position.y += n.v * dt; n.o.position.z += 0.035 * dt; n.o.rotation.z += 7 * dt; if (n.o.position.y < 0.886) { n.o.position.y = 0.886; if (Math.abs(n.v) < 0.12) n.fall = 9; else n.v *= -0.28; } } }
    // quill
    S.write = damp(S.write, S.writeTo, 4, dt); S.quill[0] = damp(S.quill[0], S.quillTo[0], S.quillTo[0] > S.quill[0] ? 34 : 14, dt); S.quill[1] = damp(S.quill[1], S.quillTo[1], 16, dt); const far = Math.hypot(S.quillTo[0] - S.quill[0], S.quillTo[1] - S.quill[1]); S.lift = damp(S.lift, clamp(far * 3) * 0.02, 10, dt); { const a = onPage(S.quill[0], S.quill[1], still), j = S.write * 0.0016; a.x += Math.sin(now * 23) * j; a.z += Math.sin(now * 31 + 1) * j * 0.7; a.y += S.lift + 0.0004; node.quill.position.copy(a); S.aside = damp(S.aside, S.asideTo, 7, dt); node.quill.quaternion.setFromAxisAngle(Y, -1.0 * S.aside).multiply(rest.quill.q).multiply(Q.setFromAxisAngle(Y, Math.sin(now * 11) * 0.03 * S.write + Math.sin(now * 0.7) * 0.006)); tip.position.copy(a); }
    // flames, and the light they throw
    const on = (w, seed, calm) => flicker(now, seed, calm) * w.power; wick.quill.power = user.quill ?? 0.75 + S.write * 0.55; S.brazier = damp(S.brazier, S.brazierTo, 1.8, dt); S.pumpPhase += dt * S.pumpRate; const stroke = S.pumpRate > 0.01 ? 0.5 - 0.5 * Math.cos(S.pumpPhase * Math.PI * 2) : 0; S.pump = damp(S.pump, stroke, 12, dt); const blaze = S.brazier * (1 + S.pump * 0.35) * flicker(now * 1.3, 4, 2.2);
    S.gem = damp(S.gem, S.gemTo, 2, dt); S.gemMix = damp(S.gemMix, S.gemMixTo, 2, dt); tone.lerp(toneTo, 1 - Math.exp(-2 * dt)); const pulse = S.gem * (0.94 + 0.06 * Math.sin(now * 0.9) + 0.03 * Math.sin(now * 2.3));
    const l = light.level; l.cold = user.cold * world.glow; l.candle = user.candle * on(wick.candle, 1); l.hearth = user.hearth * flicker(now * 0.7, 9, 0.8); l.flames = user.flames * (on(wick.sconce_1, 2) + on(wick.sconce_2, 3) + on(wick.lamp, 6)) / 3; l.brazier = user.brazier * blaze; l.gem = user.gem * pulse; l.mana = user.mana * (0.45 + 0.42 * S.mana.large + 0.45 * S.mana.small); light.shared.uGemTone.value.set(tone.r, tone.g, tone.b, S.gemMix);
    still.copy(tip.position); still.x -= 0.004; still.y += 0.013; still.z += 0.004; light.gleam(0, still, [1, 0.46, 0.15], 0.0009 * wick.quill.power * flicker(now * 1.5, 12, 1.6), 0.00012);
    for (const [k, w] of Object.entries(wick)) w.lean = (k === "quill" ? -0.1 : 0.05) + Math.sin(now * 1.3 + w.wide * 900) * 0.05 + shake.k * Math.sin(now * 21) * 0.6; burning.update(now); pan.update(now, blaze * user.brazier);
    // gem, bowl, elixir
    { const u = jewel.material.uniforms; u.uTime.value = now; u.uPower.value = pulse; u.uTone.value.setRGB(tone.r, tone.g * 0.85, tone.b); u.uRoom.value = 0.25 + 0.75 * Math.min(1.2, (l.candle + l.hearth) / 2); S.bowl = damp(S.bowl, S.bowlTo, 1.5, dt); const w = water.material.uniforms; w.uTime.value = now; w.uGlow.value = S.bowl + S.bowlMore; w.uRoom.value = u.uRoom.value; }
    for (const [k, e] of Object.entries(elixir)) { const t = S.tilt[k], was = e.level, to = damp(was, S.mana[k], 1.6, dt); e.set(to); t[1] += (-t[0] * 60 - t[1] * 1.5) * dt; t[0] += t[1] * dt; const u = e.uniforms; u.uTime.value = now; u.uTilt.value.set(clamp(t[0], -0.35, 0.35), clamp(t[0] * 0.4, -0.2, 0.2)); u.uFizz.value = damp(u.uFizz.value, clamp(Math.abs(S.mana[k] - to) * 9), 3, dt); u.uPower.value = user.mana; u.uRoom.value = l.candle; }
    // dial, hourglass, scale, bellows
    if (S.dial !== S.dialTo) S.dial = Math.abs(S.dialTo - S.dial) < 0.001 ? S.dialTo : damp(S.dial, S.dialTo, 8, dt); { const k = Math.floor(S.dial), f = S.dial - k, u = mats.ring_mode.uniforms, pose = (i, q) => { const n = ((q % 5) + 5) % 5, s = SPOTS[n]; u.uPose.value[i].copy(rest.ring_mode.m).multiply(M4.makeRotationY(n * 72 * RAD)); (i ? u.uBoxB : u.uBox).value = s.uBox.value; (i ? u.uAtB : u.uAt).value = s.uAt.value; }; pose(0, k); pose(1, k + 1); u.uTurn.value = f; node.ring_mode.quaternion.copy(rest.ring_mode.q).multiply(Q.setFromAxisAngle(Y, S.dial * 72 * RAD)); }
    if (S.flip !== S.flipTo) { S.flip = Math.min(S.flipTo, S.flip + dt * 1.25); const e = S.flip % 1, k = e * e * (3 - 2 * e); hour.rotation.z = S.flip === S.flipTo ? 0 : -k * Math.PI; hour.position.y = rest.hourglass.p.y + Math.sin(k * Math.PI) * 0.03; if (S.flip === S.flipTo) S.sand = 1 - S.sand; } S.sand = Math.max(0, S.sand - dt / 90); { const top = clamp(S.sand), low = 1 - top; if (node.sand_top) { node.sand_top.visible = top > 0.01; heap(node.sand_top, 0.044, Math.cbrt(Math.max(0.02, top))); heap(node.sand_low, 0.0093, 0.35 + 0.65 * Math.cbrt(Math.max(0.02, low))); node.sand_fall.visible = top > 0.01 && S.flip === S.flipTo; } }
    S.scale = damp(S.scale, S.scaleTo, 2.4, dt); { const b = node.scale_beam, a = -(S.scale - 7 + Math.sin(now * 0.9) * 0.25) * RAD; b.quaternion.copy(rest.scale_beam.q).multiply(Q.setFromAxisAngle(Z, a)); for (const [n, s] of [["scale_pan_l", -1], ["scale_pan_r", 1]]) node[n].position.copy(P0.set(s * 0.066, -0.0012, 0).applyQuaternion(b.quaternion).add(b.position)); } coins.forEach((c, i) => { c.visible = i < S.coins; }); post.forEach((c, i) => { const want = i < S.letters; c.userData.k = damp(c.userData.k ?? 1, want ? 1 : 0, 5, dt); c.visible = c.userData.k > 0.02; c.position.y = c.userData.y + (1 - c.userData.k) * 0.12; }); if (node.letters_stone) node.letters_stone.position.y = damp(node.letters_stone.position.y, rest.letters_stone.p.y - (post.length - S.letters) * 0.005, 6, dt);
    node.bellows_top.quaternion.copy(rest.bellows_top.q).multiply(Q.setFromAxisAngle(Z, -S.pump * 10 * RAD)); mats.bellows_lung.uniforms.uOpen.value = -S.pump * (10 / 17);
    // things that swing, sink and glow
    if (!swings.has("hanging_lamp")) swings.set("hanging_lamp", { a: 0, v: 0 }); swings.get("hanging_lamp").v += Math.sin(now * 0.63) * 0.02 * dt * world.wind; for (const [n, s] of swings) { const [w, d, axis, far_] = freq[n] ?? [6.5, 0.7, Z, 0.12]; s.v += (-s.a * w * w - s.v * d) * dt; s.a += s.v * dt; node[n]?.quaternion.copy(rest[n].q).multiply(Q.setFromAxisAngle(axis, clamp(s.a * far_, -0.5, 0.5))); }
    for (const [n, t] of presses) { const o = node[n], k = t + dt * 4.5; if (k >= 1) { presses.delete(n); o.position.copy(rest[n].p); } else { presses.set(n, k); o.position.copy(P0.set(0, (n.startsWith("seal") ? -0.0012 : -0.0034) * Math.sin(k * Math.PI), 0).applyQuaternion(o.quaternion).add(rest[n].p)); } } for (const [n, c] of heats) { const h = mats[n]?.uniforms.uHeat.value; if (h) h.lerp(P0.set(c.r, c.g, c.b), 1 - Math.exp(-7 * dt)); }
    { S.idol += Math.sign(S.idolTo - S.idol) * Math.min(Math.abs(S.idolTo - S.idol), dt / 7); const k = S.idol * S.idol * (3 - 2 * S.idol), o = node.duck; o.visible = k > 0.004; if (o.visible) { o.position.copy(rest.duck.p); o.position.y -= (1 - k) * 0.19; o.quaternion.copy(rest.duck.q).multiply(Q.setFromAxisAngle(Z, Math.sin(k * 9) * 0.05 * (1 - k))); } }
    if (turning) { turning.t += dt / 0.95; if (turning.t >= 1) { turning = null; leaf.visible = false; } else bend(turning.way > 0 ? turning.t : 1 - turning.t); }
    { const b = Math.sin(now * 1.15), u = mats.cat.uniforms.uBreath.value; u.set(0.5 + 0.5 * b, Math.sin(now * 1.15 - 0.6), 0); } knights.forEach((k, i) => { if (k.ember) { const p = k.eyes * (0.9 + 0.1 * Math.sin(now * 1.7 + i * 2)); k.ember.material.color.setRGB(2.6 * p, (k.bad ? 0.04 : 0.62) * p, (k.bad ? 0.02 : 0.10) * p); } }); steel.envMapIntensity = 4.6 * (0.25 * l.cold + 0.45 * l.candle + 0.3 * l.hearth);
    world.update(dt, camera); light.update();
  };
  const M4 = new THREE.Matrix4(), SPOTS = [0, 1, 2, 3, 4].map((k) => light.spot(`ring_mode@${k}`));

  // ---- ready before it is shown: every program, every picture
  renderer.setRenderTarget(finish.film.picture); renderer.compile(scene, camera); world.compile(); renderer.setRenderTarget(null); for (const u of Object.values(light.shared)) if (u.value?.isTexture) renderer.initTexture(u.value);
  update(0);
  return {
    scene, camera, light: user, set, world, knights, pace, flames: wick, finish, resize, update, onPage, state: S, get idol() { return S.idol; },
    node: (name) => node[name], names: () => Object.keys(node), rest: (name) => rest[name], material: (name) => mats[name], gleam: (i, pos, color, power, soft) => light.gleam(i, pos, color, power, soft), // 0 is the quill's
    /** Where the pointer is, -1..1: the head follows, a few centimetres, unless the hand is over the desk (see gaze.js). */ look: gaze.look, press: gaze.press, /** Something heavy: the room jumps, flames duck. */ jolt(k = 1) { if (!steady) shake.k = Math.max(shake.k, k); },
    render() { world.render(); finish.render(scene, camera, now); },
    dispose() { light.dispose(); finish.dispose(); world.dispose(); envTex.dispose(); steel.envMap.dispose(); scene.traverse((o) => { o.geometry?.dispose(); if (o.material?.dispose) o.material.dispose(); }); },
  };
}
