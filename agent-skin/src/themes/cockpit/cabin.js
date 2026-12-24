// The modelled cabin: reads assets/cabin/cabin.glb (made by art/cabin/export.py) and hands back named parts with three.js materials.
//   const cabin = await loadCabin(bytes);            // ArrayBuffer or Uint8Array; esbuild loader { ".glb": "binary" } gives the latter
//   scene.add(cabin.root);                           // same frame as interior.js: metres, y up, nothing to move
//   outside.add(cabin.bonnet);                       // belongs in the outside scene, same frame
//   cabin.face.driver.material = cabin.displayMaterial(canvasTexture);
// Names, canvas sizes and zones are listed in art/cabin/PARTS.md.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { breath } from "../../engine/breath.js";

const TILE = { leather: 0.045, brushed: 0.16, carbon: 0.0192, suede: 0.055 }; // metres covered by one repeat
const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b), COPPER = [1, 0.323, 0.074];

function createMaterials(tex, span) {
  const made = {}, use = (name, tile) => { const t = tex[name].clone(); t.repeat.setScalar(span / tile); t.needsUpdate = true; return t; };
  const M = (name, color, o = {}, baked = true) => { const m = new THREE.MeshPhysicalMaterial({ color, ...o }); m.name = name; if (baked) Object.assign(m, { aoMap: tex.occlusion, lightMap: tex.glow, lightMapIntensity: 0 }); return (made[name] = m); };
  const k = (v) => new THREE.Vector2(v, -v); // the texture's v runs down, as in glTF, so green is turned over
  M("leather", rgb(0.0165, 0.0140, 0.0128), { normalMap: use("leather_normal", TILE.leather), roughnessMap: use("leather_rough", TILE.leather), normalScale: k(0.8), roughness: 0.92, specularIntensity: 0.6, sheen: 0.12, sheenRoughness: 0.45, sheenColor: rgb(0.20, 0.15, 0.12) });
  M("suede", rgb(0.0190, 0.0175, 0.0172), { map: use("suede_nap", TILE.suede), roughness: 1, sheen: 0.6, sheenRoughness: 0.38, sheenColor: rgb(0.070, 0.062, 0.060), specularIntensity: 0.25 });
  M("carbon", rgb(0.055, 0.054, 0.057), { envMapIntensity: 2.2, map: use("carbon_tone", TILE.carbon), normalMap: use("carbon_normal", TILE.carbon), normalScale: k(1), metalness: 0.45, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.45 });
  M("alu", rgb(0.40, 0.39, 0.38), { normalMap: use("brushed_normal", TILE.brushed), roughnessMap: use("brushed_rough", TILE.brushed), normalScale: k(0.15), metalness: 1, roughness: 0.95 });
  M("satin", rgb(0.34, 0.33, 0.32), { metalness: 1, roughness: 0.47 });
  M("chrome", rgb(0.34, 0.33, 0.32), { metalness: 1, roughness: 0.3 }); M("piano", rgb(0.0020, 0.0020, 0.0022), { roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.17 });
  M("black", rgb(0.0070, 0.0070, 0.0074), { roughness: 0.7, specularIntensity: 0.45 }); M("soft", rgb(0.0045, 0.0044, 0.0044), { roughness: 0.92, specularIntensity: 0.4 }); M("rubber", rgb(0.0045, 0.0045, 0.0045), { roughness: 0.85, specularIntensity: 0.5 });
  M("stitch", rgb(0.42, 0.136, 0.031), { roughness: 0.78 }, false); M("paint", rgb(0.016, 0.019, 0.026), { metalness: 0.6, roughness: 0.36, envMapIntensity: 0.35 }, false); // soft, so that the small night environment does not show as squares
  // Displays: true black behind, and one cover sheet that adds only what it reflects, tinted like an anti-reflective coat.
  made.screen = new THREE.MeshBasicMaterial({ color: rgb(0.0006, 0.0006, 0.0007) }); made.screen.name = "screen";
  M("glass", rgb(0, 0, 0), { roughness: 0.17, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, specularIntensity: 0.4, specularColor: rgb(0.72, 0.80, 1) }, false);
  for (const [name, c] of [["ambient", [0, 0, 0]], ["glow", [0, 0, 0]], ["mark", [2.0, 0.646, 0.148]], ["mark_deny", [0.12, 0.012, 0.006]], ["mark_allow", [0.015, 0.12, 0.036]]]) { made[name] = new THREE.MeshBasicMaterial({ color: rgb(...c) }); made[name].name = name; }
  return made;
}

export async function loadCabin(data) {
  const bytes = data instanceof ArrayBuffer ? data : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, ""), root = gltf.scene, { textures, uvSpan } = gltf.asset.extras, tex = {};
  await Promise.all(textures.map(async (name, i) => { const t = tex[name] = await gltf.parser.getDependency("texture", i); t.name = name; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }));
  tex.occlusion.channel = tex.glow.channel = 1; tex.glow.colorSpace = THREE.SRGBColorSpace;
  await breath(); const material = createMaterials(tex, uvSpan), node = {}, face = {}, light = {}, meshes = [];
  root.traverse((o) => { node[o.name] = o; if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    const role = o.material.name, basic = role.startsWith("face_") || !material[role].isMeshPhysicalMaterial, glass = role === "glass"; o.receiveShadow = !basic && !glass; o.castShadow = !basic && !glass && role !== "stitch" && role !== "paint";
    if (role.startsWith("face_")) { face[role.slice(5)] = o; o.material = material.screen; continue; }
    o.material = role === "glow" ? (light[o.parent.name.replace("glow_", "")] = material.glow.clone()) : material[role]; if (glass) o.renderOrder = 5;
  }
  await breath(); // The parts that never move throw their shadow as one: the same triangles, one draw instead of nine. It is never seen itself, see `shadowed`.
  const fixed = meshes.filter((o) => o.castShadow && o.name.startsWith("static_")), shade = new THREE.MeshBasicMaterial(); shade.visible = false; root.updateMatrixWorld(true);
  { const pos = [], index = [], v = new THREE.Vector3(), out = root.matrixWorld.clone().invert(); for (const o of fixed) { const { position: P } = o.geometry.attributes, first = pos.length / 3; for (let i = 0; i < P.count; i++) pos.push(...v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(out)); for (const i of o.geometry.index.array) index.push(first + i); o.castShadow = false; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); const o = new THREE.Mesh(g, shade); o.name = "shadow_of_fixed"; o.castShadow = true; root.add(o); }
  /** The material is there only while the shadow of this lamp is drawn. */ const shadowed = (lamp, scene) => { const was = lamp.shadow.updateMatrices; lamp.shadow.updateMatrices = function (...a) { shade.visible = true; return was.apply(this, a); }; scene.onBeforeRender = () => { shade.visible = false; }; };
  await breath(); // Width over height of each display, measured along its (curved) surface, for the canvas behind it.
  const aspect = Object.fromEntries(Object.entries(face).map(([name, o]) => { const g = o.geometry, P = g.attributes.position, T = g.attributes.uv, I = g.index, p = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3(); let W = 0, H = 0, n = 0; // dP/du and dP/dv, weighted by triangle area in uv
    for (let i = 0; i < I.count; i += 3) { const [a, b, d] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; [a, b, d].forEach((k, j) => p[j].fromBufferAttribute(P, k).multiply(o.scale)); const u1 = T.getX(b) - T.getX(a), v1 = T.getY(b) - T.getY(a), u2 = T.getX(d) - T.getX(a), v2 = T.getY(d) - T.getY(a), k = u1 * v2 - u2 * v1; if (Math.abs(k) < 1e-9) continue; p[1].sub(p[0]); p[2].sub(p[0]); W += e.copy(p[1]).multiplyScalar(v2).addScaledVector(p[2], -v1).length(); H += f.copy(p[2]).multiplyScalar(u1).addScaledVector(p[1], -u2).length(); n++; }
    return [name, n ? W / H : 1]; }));
  const bonnet = node.bonnet; root.remove(bonnet); root.updateMatrixWorld(true);

  // A lit display: canvas as light, edges fading softly into the black border. Set material.color to dim it.
  const displayMaterial = (map, soft = 0.012) => { const m = new THREE.MeshBasicMaterial({ map, color: 0x000000 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>\n{ vec2 e = min(vMapUv, 1. - vMapUv) / vec2(${soft.toFixed(4)}, ${(soft * 3).toFixed(4)}); diffuseColor.rgb *= smoothstep(0., 1., e.x) * smoothstep(0., 1., e.y); }`); }; m.customProgramCacheKey = () => `display${soft}`; return m; };

  // Rings round the mode and model panes and the rotary. level: 0 off, 0.12 idle, 0.5 pointer over it, 1 active; eased when dt is given.
  const now = {}, setLight = (name, level, dt = Infinity, color = COPPER) => { now[name] = (now[name] ?? 0) + (level - (now[name] ?? 0)) * (1 - Math.exp(-12 * dt)); light[name].color.setRGB(...color).multiplyScalar(now[name] * 2.2); };
  for (const name in light) setLight(name, 0.12);
  // Baked light of the ambient line and the displays on the leather, suede and carbon around them; v 0..1 follows the ignition.
  const setPower = (v) => { for (const m of Object.values(material)) if (m.lightMap) m.lightMapIntensity = (m === material.carbon ? 22 : 14) * v; material.ambient.color.setRGB(1.15, 0.371, 0.085).multiplyScalar(v); }; setPower(0);

  // Stretch a unit-long wiper part from a to b with its rubber edge toward `inward` (the glass side).
  const y = new THREE.Vector3(), x = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4();
  const layWiper = (part, a, b, inward) => { y.subVectors(b, a); const length = y.length(); y.divideScalar(length); x.crossVectors(y, inward).normalize(); z.crossVectors(x, y); part.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z)); part.position.addVectors(a, b).multiplyScalar(0.5); part.scale.set(1, length, 1); };

  // Invisible targets for the pointer. The touch strip and panes use their own faces: the raycast uv gives the zone.
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false }), hit = { touch: face.touch, mode: face.mode, model: face.model }, target = (name, parent, w, h, d, cx, cy, cz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMaterial); o.name = `hit_${name}`; o.position.set(cx, cy, cz); parent.add(o); hit[name] = o; };
  target("effort", node.spine, 0.066, 0.066, 0.02, 0, 0, 0.009); target("deny", node.paddle_deny, 0.09, 0.115, 0.02, -0.045, 0.03, 0.003); target("allow", node.paddle_allow, 0.09, 0.115, 0.02, 0.045, 0.03, 0.003);

  return { root, shadowed, bonnet, node, face, aspect, hit, light, setLight, setPower, displayMaterial, layWiper, material, texture: tex };
}
