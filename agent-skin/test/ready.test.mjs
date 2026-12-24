// What the first picture needs is ready before it, and nothing is drawn meanwhile (src/engine/ready.js), with a chip that only writes down what it is told.   node --test test/ready.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import * as THREE from "three";
import { ready } from "../src/engine/ready.js";

const make = ({ slow = 0 } = {}) => {
  const did = [], program = () => { let asks = slow; const p = { asked: 0, isReady: () => asks-- <= 0, getUniforms() { p.asked++; }, getAttributes() {} }; return p; }, programs = [program(), program()];
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: () => ({}), flush() {}, isContextLost: () => false, clientWaitSync: () => 3, deleteSync() {} };
  const renderer = { info: { programs }, getContext: () => gl, render: () => did.push("DRAWN"), compile(some, camera, scene) { some.traverse((o) => did.push(o.name)); }, initTexture: (t) => did.push(`picture ${t.name}`) };
  const texture = (name) => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.name = name; t.needsUpdate = true; return t; }, thing = (name, more = {}) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(more)); o.name = name; return o; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), hidden = thing("hidden", { map: texture("of the hidden") }), aside = thing("aside"); hidden.visible = false; aside.layers.set(3); scene.add(thing("seen", { map: texture("map") }), hidden, aside); scene.background = texture("sky");
  return { did, renderer, scene, camera, programs, theme: { parts: { renderer }, updates: 0, again: 0, update() { this.updates++; }, render() { renderer.render(scene, camera); }, rehearse() { this.again++; } } };
};

test("what is seen is prepared, what is hidden is not, and nothing is drawn", async () => {
  const { did, theme, renderer, programs } = make({ slow: 2 }), real = renderer.render; await ready(theme);
  assert.deepEqual(did, ["seen", "picture sky", "picture map"]); assert.equal(theme.again, 1, "the theme marks again what it draws only once"); assert.equal(renderer.render, real, "the renderer draws again afterwards"); assert.deepEqual(programs.map((p) => p.asked), [1, 1]);
});
test("a render that fails leaves the renderer and the theme as they were", async () => {
  const { theme, renderer } = make(), real = renderer.render; theme.render = () => { throw new Error("no"); }; await assert.rejects(ready(theme)); assert.equal(renderer.render, real); assert.equal(theme.again, 1);
});
test("a theme that says nothing is left alone, and so is one that nobody waits for any more", async () => {
  const a = make(); delete a.theme.rehearse; await ready(a.theme); assert.deepEqual(a.did, []);
  const b = make(); b.theme.loaded = Promise.resolve(); await ready(b.theme, () => true); assert.deepEqual(b.did, []);
});
test("pictures out of files are waited for, and a file that fails does not stop the theme", async () => {
  const { did, theme } = make(); theme.loaded = Promise.reject(new Error("no file")); await ready(theme); assert.equal(theme.updates, 1); assert.ok(did.includes("seen"));
});
test("a program that is let go meanwhile is not waited for and not asked", async () => {
  const { theme, programs } = make(), gone = { isReady() { this.asks = (this.asks ?? 0) + 1; if (this.asks > 1) throw new Error("asked a program that is gone"); setTimeout(() => programs.splice(programs.indexOf(gone), 1), 0); return false; }, getUniforms() { throw new Error("gone"); }, getAttributes() {} }; programs.splice(1, 0, gone); const other = programs[2];
  await ready(theme); assert.equal(gone.asks, 1); assert.equal(other.asked, 1, "the others are asked all the same");
});
