import * as THREE from "three";
/** Joins simple shapes without index into one; only places and normals. */
export function join(list) { const g = new THREE.BufferGeometry(); for (const name of ["position", "normal"]) { const n = list.reduce((s, q) => s + q.attributes[name].array.length, 0), a = new Float32Array(n); let i = 0; for (const q of list) { a.set(q.attributes[name].array, i); i += q.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(a, 3)); } return g; }
