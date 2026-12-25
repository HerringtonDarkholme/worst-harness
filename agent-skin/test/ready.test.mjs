// What the first picture needs is ready before it, and nothing is drawn meanwhile (src/engine/ready.js), with a chip that only writes down what it is told.   node --test test/ready.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import * as THREE from "three";
import { ready } from "../src/engine/ready.js";

const make = ({ slow = 0 } = {}) => {
  const did = [], program = () => { let asks = slow; const p = { asked: 0, isReady: () => asks-- <= 0, getUniforms() { p.asked++; }, getAttributes() {} }; return p; }, programs = [program(), program()];
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: () => ({}), flush() {}, isContextLost: () => false, clientWaitSync: () => 3, deleteSync() {} };
  const renderer = { info: { programs }, getContext: () => gl, to: null, getRenderTarget() { return this.to; }, setRenderTarget(t) { this.to = t; }, render: () => did.push("DRAWN"), compile(some, camera, scene) { some.traverse((o) => did.push(o.name)); }, initTexture: (t) => did.push(`picture ${t.name}`) };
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
test("the programs are begun a few at a time, each for the picture and the surroundings it was noted with", async () => {
  const { theme, renderer, scene, camera, did } = make(), far = { name: "far" }, sky = scene.background, seen = []; for (let i = 0; i < 20; i++) { const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); o.name = `thing ${i}`; scene.add(o); }
  renderer.compile = (some, c, s) => { let n = 0; some.traverse((o) => { did.push(o.name); n++; }); seen.push([n, renderer.to?.name ?? "screen", s.background, c.layers.mask]); };
  theme.render = () => { renderer.setRenderTarget(far); scene.background = null; camera.layers.set(3); renderer.render(scene, camera); camera.layers.set(0); scene.background = sky; renderer.setRenderTarget(null); renderer.render(scene, camera); };
  await ready(theme); assert.equal(did.filter((n) => /^thing/.test(n)).length, 20); assert.ok(seen.every(([n]) => n <= 6)); assert.deepEqual(seen[0], [1, "far", null, 8]); assert.ok(seen.slice(1).every(([, to, back, mask]) => to === "screen" && back === sky && mask === 1)); assert.equal(renderer.to, null); assert.equal(scene.background, sky); assert.equal(camera.layers.mask, 1);
});
test("no more than six programs of its own are translated at the same time", async () => {
  const { theme, renderer, scene, programs } = make(); let open = 0, most = 0; for (let i = 0; i < 40; i++) scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()));
  renderer.compile = (some) => some.traverse(() => { const p = { done: false, isReady: () => p.done, getUniforms() {}, getAttributes() {} }; programs.push(p); most = Math.max(most, ++open); setTimeout(() => { p.done = true; open--; }, 5); });
  await ready(theme); assert.equal(open, 0); assert.equal(programs.length, 43); assert.ok(most <= 12, `${most}: those that are left, and the next six`);
});
test("compile() in the first render of a theme is spread out as well", async () => {
  const { theme, renderer, scene, camera } = make(), own = renderer.compile; let most = 0, all = 0; for (let i = 0; i < 20; i++) scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial())); renderer.compile = (some) => { let n = 0; some.traverse(() => n++); most = Math.max(most, n); all += n; }; const mine = renderer.compile;
  theme.render = () => { renderer.compile(scene, camera); }; await ready(theme); assert.equal(all, 23, "the hidden ones too"); assert.ok(most <= 6); assert.equal(renderer.compile, mine); assert.ok(own);
});
test("each program is begun with the material that was on the thing when it was noted", async () => {
  const { theme, renderer } = make(), sheet = new THREE.Mesh(new THREE.BufferGeometry(), null), camera = new THREE.PerspectiveCamera(), seen = [], [a, b] = ["a", "b"].map((name) => { const m = new THREE.MeshBasicMaterial(); m.name = name; return m; }); renderer.compile = (some) => some.traverse((o) => seen.push(o.material.name));
  theme.render = () => { for (const m of [a, b]) { sheet.material = m; renderer.render(sheet, camera); } }; await ready(theme); assert.deepEqual(seen, ["a", "b"]); assert.equal(sheet.material, b);
});
test("what casts a shadow gets the program for that as well, once for each kind", async () => {
  const { theme, renderer, scene } = make(), light = new THREE.DirectionalLight(), seen = []; light.castShadow = true; scene.add(light); renderer.shadowMap = { enabled: true }; for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()); o.castShadow = true; scene.add(o); }
  renderer.compile = (some) => some.traverse((o) => { if (o.material.isMeshDepthMaterial) seen.push([o.material.side, !!renderer.to]); }); await ready(theme); assert.deepEqual(seen, [[THREE.BackSide, true]]); assert.ok(scene.children.every((o) => !o.material?.isMeshDepthMaterial));
});
