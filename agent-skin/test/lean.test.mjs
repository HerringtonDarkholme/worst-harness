// The cars have fewer triangles than their files, still fewer far away, and the same points: paint, seams and baked shade stay.   node --test test/lean.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { BoxGeometry, Mesh, MeshStandardMaterial, Scene, SphereGeometry } from "three"; import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js"; import { LEAN, thin } from "../src/themes/cockpit/world/vehicles.js";
await MeshoptSimplifier.ready; const count = (g) => g.index.count / 3;
test("a fine ball of the size of a wheel gets two leaner lists over the same points", () => {
  const s = new Scene(), g = new SphereGeometry(0.33, 160, 120), was = count(g), m = new Mesh(g, new MeshStandardMaterial()); s.add(m); thin(s); const far = g.userData.far; assert.ok(count(g) < was * 0.5, `${count(g)} of ${was}`); assert.ok(count(far) < count(g) * 0.5, `${count(far)}`); assert.equal(far.attributes.position, g.attributes.position); assert.equal(far.attributes.normal, g.attributes.normal);
  const P = g.attributes.position; let worst = 0; for (const q of [g, far]) { const I = q.index; for (let i = 0; i < I.count; i += 3) { const c = [0, 1, 2].map((k) => (P.getComponent(I.getX(i), k) + P.getComponent(I.getX(i + 1), k) + P.getComponent(I.getX(i + 2), k)) / 3); worst = Math.max(worst, 0.33 - Math.hypot(...c)); } } assert.ok(worst < 0.012, `flat by ${worst}`);
});
test("a plain box keeps its corners, a second call changes nothing", () => { const s = new Scene(), g = new BoxGeometry(1, 1, 1); s.add(new Mesh(g, new MeshStandardMaterial())); thin(s); assert.equal(count(g), 12); const far = g.userData.far; thin(s); assert.equal(g.userData.far, far); });
test("no flicker at the border", () => assert.ok(LEAN[1] - LEAN[0] >= 1));
