// Merges tinted parts into one geometry for partsMaterial, so a whole structure is one draw call.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const createKit = () => {
  const pos = [], nor = [], tint = [], mat = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), c = new THREE.Color();
  const kit = {
    // look: { color, rough, metal, glow, retro }
    add(geometry, look, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = [1, 1, 1]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(...s))); c.set(look.color ?? 0x808080);
      const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); tint.push(c.r, c.g, c.b); mat.push(look.rough ?? 0.6, look.metal ?? 0, look.glow ?? 0, look.retro ?? 0); }
      g.dispose(); return kit;
    },
    box: (w, h, d, look, at, turn) => kit.add(new THREE.BoxGeometry(w, h, d), look, at, turn),
    slab: (w, h, d, r, look, at, turn) => kit.add(new RoundedBoxGeometry(w, h, d, 2, r), look, at, turn),
    rod: (r, l, look, at, turn, n = 10) => kit.add(new THREE.CylinderGeometry(r, r, l, n), look, at, turn),
    // A straight tube between two points.
    strut(a, b, r, look, n = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), t = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return kit.rod(r, d.length(), look, A.add(B).multiplyScalar(0.5).toArray(), [t.x, t.y, t.z], n); },
    build() { const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); set("position", pos, 3); set("normal", nor, 3); set("aTint", tint, 3); set("aMat", mat, 4); return g; },
  };
  return kit;
};
