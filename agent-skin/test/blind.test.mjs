// The mask that spares the sea behind the hull: drawn again only when the head has moved, off when everything must be seen, and it leaves the renderer as it was.   node --test test/blind.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import * as THREE from "three";
import { createBlind } from "../src/themes/abyss/blind.js";
const setup = () => {
  let color = new THREE.Color(0x123456), alpha = 0.25, target = null; const drawn = [], renderer = { autoClear: false, getClearColor: (c) => c.copy(color), getClearAlpha: () => alpha, setClearColor(c, a) { color = new THREE.Color(c); alpha = a; }, getRenderTarget: () => target, setRenderTarget(t) { target = t; }, render(what) { drawn.push([target.width, target.height, what]); } };
  const hull = new THREE.Group(), wall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), sea = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1.7, 0.1, 100); wall.position.set(2, 0, -5); hull.add(wall); camera.updateMatrixWorld();
  return { renderer, drawn, sea, camera, wall, blind: createBlind(renderer, { solid: [hull], scene: sea }), state: () => [color.getHex(), alpha, target, renderer.autoClear], picture: { width: 1601, height: 800 } };
};
test("drawn small, once for as long as the head stays where it is", () => {
  const { renderer, drawn, sea, camera, wall, blind, state, picture } = setup(), before = state(); blind.update(camera, picture); assert.equal(drawn.length, 2); assert.deepEqual(drawn[0].slice(0, 2), [201, 100]); assert.deepEqual(state(), before);
  assert.deepEqual(drawn[0][2].children[0].matrixWorld.elements, wall.matrixWorld.elements); assert.ok(blind.sheet.visible); assert.equal(sea.children[0], blind.sheet);
  blind.update(camera, picture); assert.equal(drawn.length, 2); camera.position.x += 1e-5; camera.updateMatrixWorld(); blind.update(camera, picture); assert.equal(drawn.length, 2);
  camera.position.x += 0.1; camera.updateMatrixWorld(); blind.update(camera, picture); assert.equal(drawn.length, 4); blind.update(camera, { width: 800, height: 400 }); assert.equal(drawn.length, 6); assert.deepEqual(drawn[4].slice(0, 2), [100, 50]); assert.ok(renderer);
});
test("many small steps add up: the mask follows", () => { const { drawn, camera, blind, picture } = setup(); blind.update(camera, picture); for (let i = 0; i < 100; i++) { camera.position.x += 0.0005; camera.updateMatrixWorld(); blind.update(camera, picture); } assert.ok(drawn.length > 2 && drawn.length < 100, `${drawn.length}`); });
test("off while water runs down the glass, and drawn anew after it", () => { const { drawn, camera, blind, picture } = setup(); blind.update(camera, picture); blind.update(camera, picture, false); assert.equal(blind.sheet.visible, false); assert.equal(drawn.length, 2); blind.update(camera, picture); assert.ok(blind.sheet.visible); assert.equal(drawn.length, 4); });
test("after a rehearsal, in which nothing is drawn, it is drawn", () => { const { drawn, camera, blind, picture } = setup(); blind.update(camera, picture); blind.again(); blind.update(camera, picture); assert.equal(drawn.length, 4); });
test("nothing is left in the sea after the world is gone", () => { const { sea, blind } = setup(); blind.dispose(); assert.equal(sea.children.length, 0); });
test("before everything else in the sea, and written as depth only", () => { const { blind } = setup(), m = blind.sheet.material; assert.equal(blind.sheet.renderOrder, -1e6); assert.equal(m.colorWrite, false); assert.ok(m.depthWrite && m.depthTest); });
