// Season One: a long list of choices keeps its last entries in sight and lit.   node --test test/season-choices.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import * as THREE from "three";
const pen = () => new Proxy({ font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.55 }; }, createLinearGradient: () => ({ addColorStop() {} }) }, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createChoices } = await import("../src/themes/season/choices.js"), { view } = await import("../src/themes/season/flat.js");
const list = (n, detail) => [...Array.from({ length: n }, (_, i) => ({ label: `Choice number ${i + 1}`, detail, index: i, act: { name: "pick", payload: { index: i } } })), { label: "That's all", small: true, act: { name: "pick", payload: {} } }, { label: "Say something else…", small: true, own: true, act: { name: "own" } }];
// u, and the room between the top of the picture and the name plate, as they are in the two windows
for (const [size, u, H, name] of [["900x600", 0.469, 600, 440], ["1440x900", 0.75, 900, 640]]) {
  const open = (n, detail) => { view.h = H; const group = new THREE.Group(), c = createChoices({ group, still: true, tick() {} }), items = list(n, detail), top = 124 * u, bottom = name - 60 * u, run = (k = 60) => { for (let i = 0; i < k; i++) { c.set("ask 1", items, { w: 900 * u, u, ratio: 1, room: bottom - top }); c.update(0.03, { x: 400, top, bottom, marks: null, typed: "", u, shown: 1 }); } return group.children.map((m) => ({ a: m.material.uniforms.uA.value, top: H - m.position.y - m.scale.y / 2, end: H - m.position.y + m.scale.y / 2 })); }; return { c, run, top, bottom }; };
  test(`${size}: nine choices and the two small entries are all in sight and fully lit`, () => {
    const { c, run, top, bottom } = open(9), bars = run(); assert.equal(bars.length, 11); for (const [i, b] of bars.entries()) { assert.ok(b.a > 0.99, `bar ${i}: ${b.a}`); assert.ok(b.top >= top - 1 && b.end <= bottom + 1, `bar ${i}: ${b.top} to ${b.end}, room ${top} to ${bottom}`); assert.equal(c.pick(400, (b.top + b.end) / 2)?.over, `bar ${i}`); }
  });
  test(`${size}: a list that is still too long scrolls, and the two small entries stay at the foot`, () => {
    const { c, run, bottom } = open(9, "A line that says more about this choice, and why it could be the right one."), seen = new Set(); run(); for (let k = 0; k < 30; k++) { const bars = run(4); for (const b of bars.slice(9)) assert.ok(b.a > 0.99 && b.end <= bottom + 1); bars.slice(0, 9).forEach((b, i) => { if (b.a > 0.99) seen.add(i); }); c.scroll(40); } assert.equal(seen.size, 9, [...seen].join(" "));
    run(); c.hot = 0; const back = run(); assert.ok(back[0].a > 0.99); c.hot = 8; assert.ok(run()[8].a > 0.99); c.hot = 10; assert.ok(run()[10].a > 0.99);
  });
  test(`${size}: four choices keep their wide bars`, () => { const { run } = open(4), bars = run(); assert.ok(Math.abs(bars[0].end - bars[0].top - 68 * u) < 2.5, `${bars[0].end - bars[0].top}`); });
}
