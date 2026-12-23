// What lay under the pointer when the button went down is what a click means, also when the view has turned meanwhile.   node --test test/drag.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
import { createDrag } from "../src/engine/drag.js"; import { createGaze } from "../src/engine/gaze.js";
const rig = () => { const on = {}, taps = [], view = { under: null }; createDrag({ root: { addEventListener: (n, f) => (on[n] = f), removeEventListener() {} }, pick: () => view.under, act() {}, tap: (e, x) => taps.push(x) }); const at = (x, y, more) => ({ button: 0, pointerId: 1, pointerType: "mouse", clientX: x, clientY: y, detail: 1, ...more }); return { on, taps, view, at }; };
const DIFF = { name: "diff" }, PLAN = { name: "plan" };
test("the view turned between down and up: the click means what was pressed", () => { const r = rig(); r.view.under = DIFF; r.on.pointerdown(r.at(100, 100)); r.view.under = PLAN; r.on.pointerup(r.at(101, 100)); r.on.click(r.at(101, 100)); assert.deepEqual(r.taps, [DIFF]); });
test("pressed beside it, and a control slid under the pointer: nothing", () => { const r = rig(); r.on.pointerdown(r.at(100, 100)); r.view.under = PLAN; r.on.pointerup(r.at(100, 100)); r.on.click(r.at(100, 100)); assert.deepEqual(r.taps, [null]); });
test("slid off before letting go: nothing", () => { const r = rig(); r.view.under = DIFF; r.on.pointerdown(r.at(100, 100)); r.on.pointerup(r.at(160, 100)); r.on.click(r.at(160, 100)); assert.deepEqual(r.taps, [null]); });
test("a click made by a key or a helper program has no press before it, so the theme looks itself", () => { const r = rig(); r.on.click(r.at(5, 5, { detail: 0 })); assert.deepEqual(r.taps, [undefined]); });
const run = (g, s) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); return { ...g.head }; };
test("the view follows the hand, rests soon over the controls, and then does not move at all", () => { const g = createGaze(); g.look(1, 0); const free = run(g, 1); assert.ok(free.x > 0.9); g.look(-1, 0.5, true); run(g, 0.25); const a = { ...g.head }, b = run(g, 2); assert.equal(a.x, b.x); assert.equal(a.y, b.y); assert.ok(Math.abs(b.x - free.x) < 0.5); });
test("a press stops it at once", () => { const g = createGaze(); g.look(1, 0); run(g, 0.1); g.press(); const x = g.head.x; run(g, 0.3); assert.equal(g.head.x, x); });
