// The menu of the Kitchen: it lands with its cover up, one can see it for a moment, and nobody has to wait.   node --test test/kitchen-menu.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { readFileSync } from "node:fs"; import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, next) => (/\.(webp|avif)$/.test(s) ? { url: `data:text/javascript,export default "${s.slice(2)}"`, shortCircuit: true } : next(s, c)) });
globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }), documentElement: { style: { setProperty() {}, removeProperty() {} } }, fonts: { ready: Promise.resolve(), addEventListener() {} } }; globalThis.addEventListener ??= () => {};
const { createWay, TIMES } = await import("../src/themes/kitchen-top/menu.js");
const run = (way, wanted, until, dt = 1 / 120) => { let t = 0; while (!until() && t < 5) { way.step(dt, wanted); t += dt; } return t; };
test("the cover lies still for about 0.3 seconds, and the page is open within 0.75", () => {
  const way = createWay(); let still = 0, t = 0; while (way.unfolded < 1 && t < 5) { way.step(1 / 120, true); t += 1 / 120; if (way.on === 1 && way.unfolded === 0) still += 1 / 120; } assert.ok(still > 0.25 && still < 0.35, still); assert.ok(t <= 0.76, t); assert.ok(TIMES.land + TIMES.stay + TIMES.open <= 0.75);
});
test("one long picture between does not lose time or go too far", () => { const way = createWay(); way.step(3, true); assert.deepEqual([way.on, way.unfolded], [1, 1]); way.step(3, false); assert.deepEqual([way.on, way.unfolded], [0, 0]); });
test("a click on the cover opens it at once; shutting is quick and starts from where it is", () => {
  const way = createWay(); run(way, true, () => way.on === 1); way.hurry(); assert.ok(run(way, true, () => way.unfolded === 1) <= TIMES.open + 0.02); assert.ok(run(way, false, () => way.on === 0) <= 0.36);
  run(way, true, () => way.unfolded > 0.5); const at = way.unfolded; way.step(0.01, false); assert.ok(way.unfolded < at && way.on === 1); assert.ok(run(way, true, () => way.unfolded === 1) < 0.3, "opened again before it was shut: no second rest"); run(way, false, () => way.on === 0); way.step(0.2, true); assert.equal(way.unfolded, 0, "the next time one sees the cover again");
});
test("with less motion it is simply there", () => { const way = createWay(); way.step(0.01, true, true); assert.deepEqual([way.on, way.unfolded], [1, 1]); way.step(0.01, false, true); assert.equal(way.on, 0); });
test("the thud comes when it lies there, the turning when it opens, each once; its pictures go to the graphics card one at a time while nothing happens", () => {
  const source = readFileSync(new URL("../src/themes/kitchen-top/menu.js", import.meta.url), "utf8"), step = /const \{ on: lay[^\n]*/.exec(source)[0]; const said = [], way = createWay(), run = new Function("way", "dt", "open", "still", "say", step); let t = 0; const at = {}; while (t < 1) { run(way, 1 / 120, true, false, (n) => { said.push(n); at[n] = t; }); t += 1 / 120; }
  assert.deepEqual(said, ["menu.land", "menu.turn"]); assert.ok(Math.abs(at["menu.land"] - TIMES.land) < 0.02 && Math.abs(at["menu.turn"] - TIMES.land - TIMES.stay) < 0.02); said.length = 0; const calm = createWay(); run(calm, 0.1, true, true, (n) => said.push(n)); assert.deepEqual(said, [], "with less motion there is only the sound of the hand");
});
