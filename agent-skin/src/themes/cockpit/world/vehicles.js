// The modelled vehicles: three sports cars (gt, mid, fastback) and the armoured truck.
// Files come from art/vehicles. Units are metres, front faces -z, origin on the ground.
//
//   const models = await parseVehicles({ gt, mid, fastback, truck });   // once, before the first frame
//   const fleet = createFleet(models, { patch: bend });                 // synchronous from here on
//   const car = fleet.car("gt", { paint: 0x5a0a12, plate: "SCOUT" }); scene.add(car.g);
//   const lorry = fleet.truck(); lorry.name("HEISENBUG"); lorry.left(0.6);
import * as THREE from "three";
import { breath } from "../../../engine/breath.js";
import { FAR_ERROR, LIGHT, NEAR_ERROR } from "./lean.js";
import { LABEL } from "../../../engine/fonts.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const PAINTS = { gt: 0x5c0a14, mid: 0x80490f, fastback: 0x0d2f52, truck: 0x2a2c2f };
const GLOW = new THREE.Color(1, 0.014, 0.006);

const bytes = async (d) => { if (d instanceof ArrayBuffer) return d; if (ArrayBuffer.isView(d)) return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength); const s = d.startsWith("data:") ? d.slice(d.indexOf(",") + 1) : /^[A-Za-z0-9+/=\s]+$/.test(d) && d.length > 4096 ? d : null; return s ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer : (await fetch(d)).arrayBuffer(); };

// Water beads for the clearcoat: a tiling normal map of small domes.
function beads(size = 256) {
  const h = new Float32Array(size * size); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const r = 1.6 + rnd() ** 4 * 7, x = rnd() * size, y = rnd() * size, R = Math.ceil(r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const q = 1 - (a * a + b * b) / (r * r); if (q > 0) { const k = ((y + b + size) & (size - 1)) * size + ((x + a + size) & (size - 1)); h[k] = Math.max(h[k], Math.sqrt(q) * r * 0.55); } } }
  const d = new Uint8Array(size * size * 4), at = (x, y) => h[((y + size) & (size - 1)) * size + ((x + size) & (size - 1))];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const nx = (at(x - 1, y) - at(x + 1, y)) / 2, ny = (at(x, y - 1) - at(x, y + 1)) / 2, l = Math.hypot(nx, ny, 1); d.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * size + x) * 4); }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

function lettering(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redraw = (...a) => { g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; }; return t; }
const fit = (g, text, max, size) => { do { g.font = `600 ${size}px ${LABEL}`; size -= 4; } while (g.measureText(text).width > max && size > 12); };
const plateArt = (g, w, h, text) => { g.fillStyle = "#d9d5c6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#23262b"; g.lineWidth = 5; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 14); g.stroke(); g.fillStyle = "#7d1f16"; g.fillRect(12, 12, 26, h - 24); g.fillStyle = "#191b20"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, text, w - 84, h * 0.86); g.letterSpacing = "4px"; g.fillText(text, w / 2 + 14, h * 0.55); };
const nameArt = (g, w, h, text) => { g.fillStyle = "#101113"; g.fillRect(0, 0, w, h); g.fillStyle = "#e4ddce"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, text, w * 0.94, h * 0.98); g.fillText(text, w / 2, h * 0.54); g.globalCompositeOperation = "source-atop"; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = "rgba(16,17,19,.75)"; for (let i = 0; i < 260; i++) g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * r() * 26); g.globalCompositeOperation = "source-over"; };

/** data: { gt, mid, fastback, truck }, each a typed array, an ArrayBuffer, a base64 string, a data URL or a URL. */
// The files hold a hundred thousand triangles for a car, most of them smaller than a pixel. Two leaner lists over the same points, so paint, seams and baked shade stay:
// one for close by, one for further away. A pixel is 4 mm wide at 8 m, and 8 mm at 15 m.
const beside = globalThis.Worker ? import("worker:./thin-worker.js").then((m) => m.default, () => null) : null; // it takes a tenth of a second and more, in which nothing on the screen would move
const inWorker = async (what) => {
  const code = await beside; if (!code) throw new Error("no worker"); const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })), w = new Worker(url);
  try { return await new Promise((yes, no) => { w.onmessage = ({ data }) => (data.error ? no(new Error(data.error)) : yes(data)); w.onerror = (e) => { e.preventDefault(); no(new Error(e.message)); }; w.postMessage(what); }); } finally { w.terminate(); URL.revokeObjectURL(url); }
};
export const LEAN = [15, 17]; // metres: nearer than the first the finer one comes, further than the second the leaner one
export async function thin(scenes) {
  const size = new THREE.Vector3(), v = new THREE.Vector3(), jobs = [], meshes = [];
  for (const scene of scenes) { scene.updateMatrixWorld(true); scene.traverse((o) => {
    const g = o.geometry; if (!o.isMesh || !g.index || g.userData.far) return; g.userData.far = g; if (g.index.count < 600) return; /* the licence plate, small parts: nothing to win */ const P = g.attributes.position, pos = new Float32Array(P.count * 3), N = g.attributes.normal, nor = new Float32Array(P.count * 3);
    o.getWorldScale(size); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).multiply(size).toArray(pos, i * 3); v.fromBufferAttribute(N, i).normalize().toArray(nor, i * 3); } meshes.push(g); jobs.push({ index: new Uint32Array(g.index.array), pos, nor });
  }); await breath(); }
  const what = { jobs, NEAR_ERROR, FAR_ERROR, LIGHT }, lists = await inWorker(what).catch(async () => (await import("./thin.js")).thinned(what));
  lists.forEach(({ near, far }, i) => { const g = meshes[i], n = g.attributes.position.count, list = (a) => new THREE.BufferAttribute(n < 65536 ? new Uint16Array(a) : a, 1); if (!near.length || !far.length) return; g.setIndex(list(near)); leaner(g, list(far)); });
}
/** The build has done it already (engine/models.mjs): the second list stands in the file */
function leaner(g, far) { const lean = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) lean.setAttribute(k, a); lean.setIndex(far); g.computeBoundingSphere(); lean.boundingSphere = g.boundingSphere; lean.userData.far = lean; g.userData.far = lean; }

export async function parseVehicles(data) {
  await MeshoptDecoder.ready; const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = {};
  await Promise.all(Object.entries(data).map(async ([k, d]) => { const b = await bytes(d); await breath(); const { scene, parser } = await loader.parseAsync(b, ""), all = []; await breath(); files[k] = scene; scene.traverse((o) => { if (typeof o.geometry?.userData.far === "number") all.push(o.geometry); }); for (const g of all) if (typeof g.userData.far === "number") leaner(g, await parser.getDependency("accessor", g.userData.far)); })); await thin(Object.keys(files).filter((k) => k !== "truck").map((k) => files[k])); return files;
}

// The light rig adds its lamps and reflections after three.js has applied occlusion, so shade those by the baked map too.
// Its mirror-sharp coat also turns lit windows into specks on tightly curved paint, so blur the lookup by the curvature on screen.
const occlude = (m) => {
  if (!m.aoMap) return m; const before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); const at = s.fragmentShader.indexOf("{ vec3 wn="); if (at < 0) return; // only when the rig is in there
    s.fragmentShader = s.fragmentShader.slice(0, at) + "vec3 unlit=outgoingLight; " + s.fragmentShader.slice(at).replace("night(vRoad,rr,.04)", "night(vRoad,rr,clamp(.11+length(fwidth(rr))*2.,.11,.4))").replace("#include <opaque_fragment>", "outgoingLight=unlit+(outgoingLight-unlit)*texture2D(aoMap,vAoMapUv).r;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `${key.call(m)}-occluded`; return m;
};

/** files: from parseVehicles. patch(material) is called once for every material before first use and may return a replacement. */
export function createFleet(files, { patch = (m) => m, rain = true } = {}) {
  const drops = rain ? beads() : null, wet = (k) => { if (!drops) return null; const t = drops.clone(); t.repeat.set(k, k); t.needsUpdate = true; return t; }, wetPaint = wet(20), shared = new Map(), owned = (m) => occlude(patch(m) ?? m);

  // One material for each role and file; the GLB supplies the baked maps.
  const make = (role, src, truck) => {
    const ao = { aoMap: src.aoMap, aoMapIntensity: 1, vertexColors: src.vertexColors }, orm = { ...ao, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap }, P = THREE.MeshPhysicalMaterial, S = THREE.MeshStandardMaterial;
    switch (role) {
      case "paint": return truck ? new S({ ...orm, map: src.map, color: 0xffffff, metalness: 0.55, roughness: 0.78 }) : new P({ ...orm, metalness: 0.88, roughness: 0.54, clearcoat: 1, clearcoatRoughness: 0.16, clearcoatNormalMap: wetPaint, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35) });
      case "glass": return new P({ color: 0x050708, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: truck ? 0.92 : 0.66, depthWrite: false });
      case "chrome": return new S({ ...ao, color: 0xd5d8dc, metalness: 1, roughness: 0.12 });
      case "metal": return new S({ ...orm, map: src.map, color: truck ? (src.map ? 0x8d8d8e : 0x4c4c4d) : 0x5d6065, metalness: 1, roughness: src.roughnessMap ? 0.5 : truck ? 0.55 : 0.24 });
      case "carbon": return new P({ ...ao, color: 0x0b0b0c, metalness: 0.1, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06 });
      case "caliper": return new P({ ...ao, color: 0xc07a12, metalness: 0.2, roughness: 0.4, clearcoat: 0.6 });
      case "rubber": return new S({ ...ao, color: 0x101011, roughness: 0.62 });
      case "interior": return new S({ ...ao, color: 0x0d0c0c, roughness: 0.78 });
      case "lamp_red": return new P({ color: 0x5a0503, emissive: GLOW, emissiveIntensity: 0.22, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.42, depthWrite: false });
      case "lamp_glow": return new S({ color: 0x200302, emissive: GLOW, emissiveIntensity: 5, roughness: 0.4 });
      case "lamp_housing": return new S({ ...ao, color: 0x1c0f0f, metalness: 0.75, roughness: 0.28, emissive: GLOW, emissiveIntensity: truck ? 0 : 0.05 });
      case "clear": return new P({ color: 0xb9c4cc, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.3, depthWrite: false });
      default: return new S({ ...orm, color: 0x0e0f11, metalness: 0.15, roughness: src.roughnessMap ? 0.85 : 0.5 });   // trim
    }
  };
  const roleOf = (m) => m.name.replace(/_plain$/, "").replace(/\.\d+$/, "");
  const material = (kind, src) => { const id = `${kind}/${src.name}/${src.vertexColors}`; if (!shared.has(id)) { const m = make(roleOf(src), src, kind === "truck"); m.name = roleOf(src); shared.set(id, owned(m)); } return shared.get(id); };

  // Clones the file, keeps geometry shared, and gives this vehicle its own copies of `own` roles.
  const spawn = (kind, own) => {
    const g = files[kind].clone(true), mats = {}, nodes = {}; g.name = kind; g.position.set(0, 0, 0);
    g.traverse((o) => {
      if (/^(body|glass|tail|plate|name_panel|lamp_\d|wheel_[a-z]{2}2?)$/.test(o.name)) nodes[o.name] ??= o;
      if (!o.isMesh) return; const role = roleOf(o.material), src = o.material;
      if (own.includes(role) && !(kind === "truck" && role === "lamp_red")) { const id = role + src.vertexColors; mats[id] ??= (() => { const m = make(role, src, kind === "truck"); m.name = role; return owned(m); })(); o.material = mats[id]; } else o.material = material(kind, src);
      if (role === "glass") o.renderOrder = 2; if (role === "lamp_red") o.renderOrder = 1; o.userData.role = role;
    });
    const wheels = Object.keys(nodes).filter((n) => n.startsWith("wheel_")).map((n) => nodes[n]), all = (role) => Object.values(mats).filter((m) => m.name === role);
    const sign = (node, w, h, art, extra) => { const map = lettering(w, h, art), m = owned(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, roughness: 0.42, ...extra })); m.name = node; nodes[node].traverse((o) => { if (o.isMesh) o.material = m; }); mats[node] = m; return (t) => map.redraw(String(t).toUpperCase()); };
    const parts = []; g.traverse((o) => { const { far } = o.geometry?.userData ?? {}; if (far && far !== o.geometry) parts.push([o, o.geometry, far]); }); let lean = false;
    const distance = (d) => { const to = lean ? d > LEAN[0] : d > LEAN[1]; if (to === lean) return; lean = to; for (const [o, near, far] of parts) o.geometry = lean ? far : near; };
    return { g, nodes, wheels, parts, all, sign, mats, distance, size: new THREE.Box3().setFromObject(files[kind]), dispose() { for (const m of Object.values(mats)) { if (m.name === "plate" || m.name === "name_panel") m.map?.dispose(); m.dispose(); } g.removeFromParent(); } };
  };

  // The four wheels of a car turn alike and carry no pictures, so all twelve pieces are one draw: every point knows its hub, and its own roughness and metalness.
  const rolled = new Map(), roll = (kind) => {
    if (rolled.has(kind)) return rolled.get(kind); const at = { position: [], normal: [], color: [], aHub: [], aSurface: [] }, near = [], far = [], v = new THREE.Vector3(), m = new THREE.Matrix4(), turn = new THREE.Matrix3(), c = new THREE.Color(); let first = 0; files[kind].updateMatrixWorld(true);
    files[kind].traverse((hub) => { if (!/^wheel_[a-z]{2}$/.test(hub.name)) return; hub.traverse((o) => {
      if (!o.isMesh) return; const { position: P, normal: N, color: C } = o.geometry.attributes, look = make(roleOf(o.material), o.material, false); m.copy(hub.matrixWorld).invert().multiply(o.matrixWorld); turn.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) { at.position.push(...v.fromBufferAttribute(P, i).applyMatrix4(m)); at.normal.push(...v.fromBufferAttribute(N, i).applyMatrix3(turn).normalize()); if (C) c.fromBufferAttribute(C, i); else c.setRGB(1, 1, 1); c.multiply(look.color); at.color.push(c.r, c.g, c.b); at.aHub.push(...hub.position); at.aSurface.push(look.roughness, look.metalness); }
      for (const i of o.geometry.index.array) near.push(first + i); for (const i of (o.geometry.userData.far ?? o.geometry).index.array) far.push(first + i); first += P.count; look.dispose();
    }); });
    const [g, lean] = [near, far].map((index) => { const q = new THREE.BufferGeometry(); q.setIndex(index); return q; }); for (const [k, list] of Object.entries(at)) { const a = new THREE.Float32BufferAttribute(list, k === "aSurface" ? 2 : 3); g.setAttribute(k, a); lean.setAttribute(k, a); }
    const box = new THREE.Box3().setFromObject(files[kind]); g.boundingSphere = lean.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.userData.far = lean.userData.far = lean; rolled.set(kind, g); return g;
  };
  /** Instead of the wheels of the file: one mesh. `turn.rotation.x` is their angle. */
  const wheeled = (v, kind) => {
    for (const w of v.wheels) w.removeFromParent(); const spin = { value: new THREE.Vector2(1, 0) }, m = owned(new THREE.MeshStandardMaterial({ vertexColors: true })), was = m.onBeforeCompile, key = m.customProgramCacheKey(), turn = new THREE.Object3D(); m.name = "wheels";
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uSpin = spin;
      s.vertexShader = s.vertexShader.replace("void main() {", "attribute vec3 aHub; attribute vec2 aSurface; uniform vec2 uSpin; varying vec2 vSurface;\nvec3 spun(vec3 p){ return vec3(p.x, p.y*uSpin.x-p.z*uSpin.y, p.y*uSpin.y+p.z*uSpin.x); }\nvoid main() { vSurface = aSurface;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = spun(objectNormal);").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = spun(transformed) + aHub;");
      s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec2 vSurface;\nvoid main() {").replace("#include <roughnessmap_fragment>", "float roughnessFactor = vSurface.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurface.y;"); };
    m.customProgramCacheKey = () => `${key} wheels`; const o = new THREE.Mesh(roll(kind), m); o.name = "wheels"; o.userData.role = "trim"; o.onBeforeRender = () => spin.value.set(Math.cos(turn.rotation.x), Math.sin(turn.rotation.x)); v.g.add(o); v.mats.wheels = m; v.wheels = [turn]; v.parts.push([o, o.geometry, o.geometry.userData.far]); return v;
  };

  // Everything but the wheels hangs off one group, so that it can roll and dive.
  const sprung = (v) => { const body = new THREE.Group(); body.name = "sprung"; for (const [n, o] of Object.entries(v.nodes)) if (!n.startsWith("wheel_")) body.add(o); v.g.add(body); return body; };

  return {
    files, /** the dear part of the first car of a kind, on its own */ roll,
    /** A car: { g, body, glass, tail, wheels, tailZ, paint(hex), plate(text), brake(0..1), distance(metres), dispose() }. */
    car(kind, { paint = PAINTS[kind], plate = "NS 41 KV" } = {}) {
      const v = wheeled(spawn(kind, ["paint", "lamp_glow", "lamp_red", "lamp_housing"]), kind), tailZ = v.size.max.z, setPlate = v.sign("plate", 512, 112, plateArt, { color: 0x9a9a98, emissiveIntensity: 0.07 });
      const setPaint = (hex) => v.all("paint").forEach((m) => m.color.set(hex)); setPaint(paint); setPlate(plate);
      const brake = (k) => { v.all("lamp_glow").forEach((m) => { m.emissiveIntensity = 3.6 + 9 * k; }); v.all("lamp_red").forEach((m) => { m.emissiveIntensity = 0.16 + 0.75 * k; }); v.all("lamp_housing").forEach((m) => { m.emissiveIntensity = 0.04 + 0.25 * k; }); }; brake(0.15);
      return { g: v.g, body: sprung(v), glass: v.nodes.glass, tail: v.nodes.tail, nodes: v.nodes, wheels: v.wheels, tailZ, paint: setPaint, plate: setPlate, brake, /** metres from the eye: far away it has fewer triangles */ distance: v.distance, all: v.all, dispose: v.dispose };
    },
    /** The truck: { g, body, wheels, lamps, glow, name(text), left(share), tailZ, dispose() }. glow.intensity is a plain number for the light rig. */
    truck({ paint = PAINTS.truck, plate = "K0 666" } = {}) {
      const v = spawn("truck", ["paint"]), body = sprung(v), tailZ = v.size.max.z;
      const lens = (e) => owned(Object.assign(new THREE.MeshPhysicalMaterial({ color: e ? 0x7a0a05 : 0x2a0504, emissive: GLOW, emissiveIntensity: e, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), { name: "lamp_red" })), on = lens(8), off = lens(0); v.mats.lampOn = on; v.mats.lampOff = off;
      const lamps = Array.from({ length: 10 }, (_, i) => v.nodes[`lamp_${i}`]), name = v.sign("name_panel", 1024, 224, nameArt, { emissiveIntensity: 0.6, roughness: 0.55 }); v.sign("plate", 512, 112, plateArt, { color: 0x777775, emissiveIntensity: 0.02 })(plate); name("");
      const glow = { intensity: 7 }; v.all("paint").forEach((m) => m.color.set(paint).multiplyScalar(2.2));
      const left = (share) => { const n = Math.ceil(share * 10 - 0.001); lamps.forEach((l, i) => l.traverse((o) => { if (o.isMesh) o.material = i < n ? on : off; })); glow.intensity = 1 + 6 * share; }; left(1);
      return { g: v.g, body, nodes: v.nodes, wheels: v.wheels, lamps, glow, name, left, tailZ, paint: (hex) => v.all("paint").forEach((m) => m.color.set(hex).multiplyScalar(2.2)), dispose: v.dispose };
    },
  };
}
