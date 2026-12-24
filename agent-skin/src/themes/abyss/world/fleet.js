// The vessels, modelled elsewhere, in the water's own material: textured skins keep their maps, everything else is one mesh.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import file from "../../../../assets/abyss/fleet.glb";
import { wet } from "./water.js";

const bytes = file instanceof Uint8Array ? file : new Uint8Array(file), gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
const GLOW = { glow_lamp: 1, glow_window: 2, glow_red: 3, glow_green: 4 }, maps = {}; let windows = null;
gltf.scene.traverse((o) => { const m = o.material; if (!m) return; if (m.map) maps[m.name] = m; if (m.name === "glow_window") windows = m.emissiveMap; for (const t of [m.map, m.normalMap, m.roughnessMap, m.emissiveMap]) if (t) t.anisotropy = 4; });
const HEADS = { head: "attribute vec4 _tint; attribute vec3 _kind; varying vec3 vT,vK;", shape: "vT=_tint.rgb; vK=_kind;" };
const LOOK = "gloss=mix(160.,9.,rough); spec=mix(.10,.75,metal)*(1.05-rough); sky=.42+.58*n.y; sky=max(sky,.05); wrap=.05;";
/** Two materials that share the switches uLampOn (0..1), uGlowing (windows and position lights) and uLampTint. */
function paint(name) {
  const u = { uLampOn: { value: 1 }, uGlowing: { value: 1 }, uLampTint: { value: new THREE.Color(1, 0.74, 0.44) } }, m = maps[name];
  const skin = wet({ uv: true, side: THREE.DoubleSide, ...HEADS, uniforms: { ...u, tC: { value: m.map }, tN: { value: m.normalMap }, tR: { value: m.roughnessMap } }, fhead: "varying vec3 vT,vK; uniform sampler2D tC,tN,tR;",
    frag: `vec3 a=texture2D(tC,vUv).rgb,r=texture2D(tR,vUv).rgb; vec3 dp=dFdx(vP),dq=dFdy(vP); vec2 ua=dFdx(vUv),ub=dFdy(vUv); vec3 px=cross(dq,n),py=cross(n,dp),T=px*ua.x+py*ub.x,B=px*ua.y+py*ub.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); vec3 q=texture2D(tN,vUv).xyz*2.-1.; n=normalize(n*q.z+(T*q.x+B*q.y)*k); float rough=r.g,metal=r.b; alb=a*vT*1.5; occ=r.r; ${LOOK}` });
  const rest = wet({ uv: true, side: THREE.DoubleSide, ...HEADS, uniforms: { ...u, tGlow: { value: windows } }, fhead: "varying vec3 vT,vK; uniform sampler2D tGlow; uniform float uLampOn,uGlowing; uniform vec3 uLampTint;",
    frag: `float metal=vK.x,rough=vK.y; int g=int(vK.z+.5); alb=vT*1.3; ${LOOK} if(g==1) emi=uLampTint*(.10+6.*uLampOn); else if(g==2) emi=texture2D(tGlow,vUv).rgb*1.7*uGlowing; else if(g==3) emi=vec3(1.,.03,.015)*3.*uGlowing; else if(g==4) emi=vec3(.02,1.,.25)*2.4*uGlowing;` });
  return { skin, rest, u };
}
const packed = new Map();
function pack(node) { // geometry of one node: textured part and the rest
  if (packed.has(node.name)) return packed.get(node.name); const skin = [], rest = []; let name = null;
  for (const o of [node, ...node.children]) { if (!o.isMesh || (o !== node && /prop|cable/.test(o.name))) continue; const g = o.geometry.clone(), m = o.material, n = g.attributes.position.count; g.setAttribute("_tint", g.attributes.color); g.deleteAttribute("color"); g.setAttribute("_kind", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [m.metalness, m.roughness, GLOW[m.name] ?? 0][i % 3]), 3)); if (m.map) { name = m.name; skin.push(g); } else rest.push(g); }
  const out = { name, skin: skin.length ? mergeGeometries(skin) : null, rest: rest.length ? mergeGeometries(rest) : null }; packed.set(node.name, out); return out;
}
/** A copy of a vessel: { object, spin: propellers, u: switches } */
export function vessel(name) {
  const root = gltf.scene.getObjectByName(name), look = paint(pack(root).name), spin = [];
  const make = (node) => { const g = new THREE.Group(), p = pack(node); for (const k of ["skin", "rest"]) if (p[k]) g.add(new THREE.Mesh(p[k], look[k])); for (const c of node.children) if (/prop|cable/.test(c.name) && /^(companion|drone|beacon)/.test(c.name)) { const q = make(c); q.position.copy(c.position); const inner = q; if (/prop/.test(c.name)) { const turn = new THREE.Group(); turn.position.copy(c.position); turn.quaternion.copy(c.quaternion); q.position.set(0, 0, 0); turn.add(inner); spin.push(inner); g.add(turn); } else g.add(q); } return g; };
  return { object: make(root), spin, u: look.u };
}
