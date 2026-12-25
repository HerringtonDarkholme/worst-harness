import * as THREE from "three";
import { CRACK_FRAG, CRACK_VERT } from "./shaders.js";

const V2 = (x, y) => new THREE.Vector2(x, y);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, flatShading: true, ...o });
const glow = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
};
// A tapered bar between two points.
const bone = (parent, a, b, r0, r1, material) => {
  const d = b.clone().sub(a);
  const m = add(parent, new THREE.CylinderGeometry(r1, r0, d.length(), 7), material);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};
const P = (x, y, z) => new THREE.Vector3(x, y, z);

export function createMage() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cloth = mat(0x1d4a48, { side: THREE.DoubleSide }), dark = mat(0x0c2022, { side: THREE.DoubleSide }), gold = mat(0xc9a25e, { metalness: 0.75, roughness: 0.35 });
  add(body, new THREE.LatheGeometry([V2(0.86, 0), V2(0.74, 0.25), V2(0.56, 0.9), V2(0.42, 1.5), V2(0.46, 1.85), V2(0.2, 2.1)], 14), cloth);
  add(body, new THREE.TorusGeometry(0.84, 0.035, 6, 28), gold, 0, 0.05).rotation.x = Math.PI / 2;
  add(body, new THREE.TorusGeometry(0.43, 0.04, 6, 20), gold, 0, 1.42).rotation.x = Math.PI / 2;
  add(body, new THREE.BoxGeometry(0.24, 1.25, 0.05), gold, 0, 0.75, 0.6).rotation.x = -0.3;
  add(body, new THREE.BoxGeometry(0.17, 1.2, 0.05), dark, 0, 0.76, 0.63).rotation.x = -0.3;
  for (const s of [-1, 1]) add(body, new THREE.ConeGeometry(0.34, 0.36, 6), gold, s * 0.42, 1.92, 0).rotation.z = -s * 0.75;
  const head = new THREE.Group(); head.position.set(0, 2.28, 0.04); body.add(head);
  const hood = add(head, new THREE.LatheGeometry([V2(0.4, -0.3), V2(0.42, 0), V2(0.33, 0.3), V2(0.13, 0.55), V2(0.02, 0.78)], 11), cloth);
  hood.rotation.x = -0.24;
  const face = add(head, new THREE.SphereGeometry(0.31, 14, 12), new THREE.MeshBasicMaterial({ color: 0x010304 }), 0, 0.02, 0.17);
  face.scale.set(0.95, 1.1, 0.95);
  const eyes = [-1, 1].map((s) => { const e = add(head, new THREE.SphereGeometry(0.047, 8, 8), glow(0x7dffd8, 3.4), s * 0.12, 0.05, 0.445); e.scale.y = 0.62; return e; });
  bone(body, P(-0.4, 1.8, 0), P(-0.72, 1.35, 0.42), 0.15, 0.24, cloth);
  const arm = new THREE.Group(); arm.position.set(0.42, 1.8, 0); body.add(arm);
  bone(arm, P(0, 0, 0), P(0.34, -0.36, 0.45), 0.15, 0.25, cloth);
  const wood = mat(0x4a3423);
  bone(arm, P(0.4, -1.75, 0.5), P(0.4, 0.95, 0.5), 0.04, 0.055, wood);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    bone(arm, P(0.4, 0.92, 0.5), P(0.4 + Math.cos(a) * 0.24, 1.18, 0.5 + Math.sin(a) * 0.24), 0.04, 0.03, gold);
    bone(arm, P(0.4 + Math.cos(a) * 0.24, 1.18, 0.5 + Math.sin(a) * 0.24), P(0.4 + Math.cos(a) * 0.12, 1.52, 0.5 + Math.sin(a) * 0.12), 0.03, 0.008, gold);
  }
  const gem = add(arm, new THREE.OctahedronGeometry(0.17), glow(0x6ff0c8, 2.2), 0.4, 1.3, 0.5);
  gem.scale.y = 1.5; gem.castShadow = false;
  const light = new THREE.PointLight(0x6ff0c8, 14, 11, 1.7); light.position.copy(gem.position); arm.add(light);
  return { group: g, body, head, arm, gem, light, eyes };
}

const HUES = [0x7dffb0, 0xffc25e, 0xff7a9c, 0x7fc4ff, 0xd8f06a, 0xffa06b];
export function createMinion(index) {
  const hue = HUES[index % HUES.length], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const tone = new THREE.Color(hue).lerp(new THREE.Color(0x18302f), 0.62), skin = mat(tone), cloak = mat(0x14292b, { side: THREE.DoubleSide }), horn = mat(0xd9cfb4);
  add(body, new THREE.IcosahedronGeometry(0.3, 1), skin, 0, 0.42, 0).scale.set(1, 1.05, 0.9);
  add(body, new THREE.ConeGeometry(0.42, 0.62, 8, 1, true), cloak, 0, 0.42, -0.06);
  const head = add(body, new THREE.IcosahedronGeometry(0.34, 1), skin, 0, 0.95, 0.03); head.scale.set(1.12, 0.9, 1);
  for (const s of [-1, 1]) {
    const e = add(body, new THREE.SphereGeometry(0.068, 8, 8), glow(hue, 3), s * 0.145, 0.97, 0.33); e.scale.y = 1.25;
    const h = add(body, new THREE.ConeGeometry(0.075, 0.36, 6), horn, s * 0.25, 1.27, 0); h.rotation.z = -s * 0.5;
    const ear = add(body, new THREE.ConeGeometry(0.09, 0.34, 5), skin, s * 0.46, 0.98, 0); ear.rotation.z = -s * 1.35;
    add(body, new THREE.SphereGeometry(0.1, 6, 5), skin, s * 0.15, 0.08, 0.05);
  }
  const arm = new THREE.Group(); arm.position.set(0.3, 0.55, 0.05); body.add(arm);
  bone(arm, P(0, 0, 0), P(0.14, -0.02, 0.2), 0.06, 0.07, skin);
  bone(arm, P(0.14, -0.35, 0.2), P(0.14, 0.42, 0.2), 0.022, 0.028, mat(0x4a3423));
  add(arm, new THREE.OctahedronGeometry(0.085), glow(hue, 2.6), 0.14, 0.5, 0.2).castShadow = false;
  return { group: g, body, arm, hue };
}

// The boss is, naturally, a bug: a horned beetle with molten cracks.
export function createBoss() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.y = 1.45;
  const shell = mat(0x23191f, { roughness: 0.32, metalness: 0.55 }), leg = mat(0x2c2024, { roughness: 0.45, metalness: 0.4 }), hornM = mat(0x5b4038, { roughness: 0.38, metalness: 0.3 });
  const crack = new THREE.ShaderMaterial({
    vertexShader: CRACK_VERT, fragmentShader: CRACK_FRAG, uniforms: { uTime: { value: 0 }, uHeat: { value: 0 }, uFlash: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const plated = (geometry, sx, sy, sz, x, y, z) => {
    const m = add(body, geometry, shell, x, y, z); m.scale.set(sx, sy, sz);
    const c = new THREE.Mesh(geometry, crack); c.scale.setScalar(1.012); m.add(c); return m;
  };
  const wings = [-1, 1].map((s) => {
    const m = plated(new THREE.SphereGeometry(1, 16, 12), 0.86, 0.92, 1.55, s * 0.36, 0.12, -0.75); m.rotation.y = s * 0.09; return m;
  });
  plated(new THREE.SphereGeometry(1, 14, 10), 1.05, 0.82, 0.75, 0, 0.12, 0.75);
  const head = new THREE.Group(); head.position.set(0, -0.08, 1.45); body.add(head);
  add(head, new THREE.IcosahedronGeometry(0.55, 1), shell).scale.set(1.05, 0.8, 0.9);
  const curve = [P(0, 0.2, 0.3), P(0, 0.55, 0.95), P(0, 1.12, 1.35), P(0, 1.72, 1.36)];
  for (let i = 0; i < 3; i++) bone(head, curve[i], curve[i + 1], 0.22 - i * 0.055, 0.165 - i * 0.055, hornM);
  for (const s of [-1, 1]) {
    bone(head, curve[3], P(s * 0.42, 2.12, 1.2), 0.075, 0.015, hornM);
    bone(head, P(s * 0.28, -0.12, 0.35), P(s * 0.46, -0.2, 0.82), 0.1, 0.07, hornM);
    bone(head, P(s * 0.46, -0.2, 0.82), P(s * 0.12, -0.24, 1.08), 0.07, 0.012, hornM);
    for (const [x, y, z, r] of [[0.4, 0.16, 0.3, 0.12], [0.5, -0.02, 0.16, 0.08], [0.27, 0.3, 0.36, 0.065]])
      add(head, new THREE.SphereGeometry(r, 10, 8), glow(0xff5a1e, 3), s * x, y, z).castShadow = false;
  }
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const l = new THREE.Group(); l.position.set(s * 0.72, -0.25, 0.75 - i * 0.75); body.add(l);
    const z = (1 - i) * 0.55;
    bone(l, P(0, 0, 0), P(s * 0.85, 0.55, z * 0.6), 0.13, 0.11, leg);
    bone(l, P(s * 0.85, 0.55, z * 0.6), P(s * 1.42, -1.18, z), 0.11, 0.025, leg);
    legs.push(l);
  }
  const core = new THREE.PointLight(0xff5a1e, 16, 9, 1.8); core.position.set(0, 0.9, 1.5); body.add(core);
  return { group: g, body, head, wings, legs, crack: crack.uniforms, core };
}
