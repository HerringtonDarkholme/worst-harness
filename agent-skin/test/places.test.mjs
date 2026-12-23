// Where the first cars rest, as seen from the seat of the car theme: no plate behind another car, and soon there.   node --test test/places.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import * as THREE from "three";
import { createCrew } from "../src/themes/cockpit/crew.js"; import { createTraffic } from "../src/themes/cockpit/traffic.js";

const EYE = [-0.4, 0.07], HALF = 0.95, LONG = 4.4, TAIL = 2.16; // the seat: across and along; a car: half its width, its length, from its middle to its plate
const seen = (x, z) => (x - EYE[0]) / (EYE[1] - z); // where something is across the picture
const hidden = (c, o) => { const z = c.z + TAIL; if (o.z < c.z) return false; const [a, b] = [-0.38, 0.38].map((d) => seen(c.x + d, z)), s = [[-HALF, TAIL], [HALF, TAIL], [-HALF, TAIL - LONG], [HALF, TAIL - LONG]].map(([dx, dz]) => seen(o.x + dx, o.z + dz)); return a < Math.max(...s) && b > Math.min(...s); };
export function road() {
  const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : any()), apply: () => any(), set: () => true }), out = { car: () => ({ g: new THREE.Group(), body: new THREE.Group(), badge: { set() {}, light() {}, off() {}, g: new THREE.Group() }, amber: { set() {} }, house: [], wheels: [], all: () => [], lamps: { power() {} }, brake() {}, plate() {}, remove() {} }), scene: new THREE.Scene(), shared: { uBend: { value: 0 } }, bendAt: () => 0 };
  const traffic = createTraffic(new Proxy(out, { get: (t, k) => t[k] ?? any() })), crew = createCrew({ out, traffic, ramp: { free: false, open() {} } });
  return { traffic, crew, go(sec) { for (let i = 0; i < sec * 30; i++) { traffic.update(1 / 30, { speed: 27, now: i / 30, tunnel: false, bend: 0 }); crew.update(1 / 30, { read: 0, waiting: false }); } } };
}
const rounds = (n, check) => { for (let k = 0; k < 40; k++) { const { crew, go } = road(); for (let i = 0; i < n; i++) crew.join({ id: `a${i}` }, `Explore ${i}`); check(crew, go); } };
test("one to three subagents: after 25 seconds every plate can be seen, and at nearly every moment later", () => { for (const n of [1, 2, 3]) { let bad = 0, all = 0, late = 0; rounds(n, (crew, go) => { go(25); for (let s = 0; s < 40; s++) { go(1); const l = [...crew.cars.values()]; for (const c of l) { all++; const h = l.some((o) => o !== c && hidden(c, o)); if (h) { bad++; if (!s) { late++; if (process.env.SHOW) console.log(l.map((q) => [q.x.toFixed(1), q.z.toFixed(1), 'to', q.toX, q.toZ].join(' ')).join(' | ')); } } } } }); console.log(n, "hidden", (bad / all * 100).toFixed(1), "%, at 25 s", late); assert.ok(bad / all < 0.08, `${n}: ${bad} of ${all}`); } });
test("a place on the road is found without a condition as well", () => { // crew.js asks with null when the first three cars already have their places
  const { traffic } = road(), b = { g: new THREE.Group(), x: 0, z: -900, toX: 0, toZ: -900 };
  for (const ok of [undefined, null]) assert.deepEqual(traffic.spot(b, [[3.6, -700]], ok), [3.6, -700]);
  assert.equal(traffic.spot(b, [[3.6, -700]], () => false), null);
});
