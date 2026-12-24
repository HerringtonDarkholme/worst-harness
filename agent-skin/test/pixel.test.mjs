// Pixel Quest: the small buttons on the post can be pressed in every window, and nothing lies between them.   node --test test/pixel.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
globalThis.document ??= { addEventListener() {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 1 }), set: () => true }) }), fonts: { addEventListener() {}, load: async () => [] } };
const { buttonsAt, PRESS, REST, TOP } = await import("../src/themes/pixel/props.js");
const { COLORS } = await import("../src/themes/pixel/board.js");
/** Pixels of the window in one block, at a height of the window: the camera sees the same height of the coast in all of them. */ const blockAt = (h) => (h * 101) / 1117;
for (const h of [600, 640, 720, 900, 1117, 1440, 2234]) test(`a window ${h} high: each answer takes ${PRESS} pixels, ${REST} between two do nothing`, () => {
  const block = blockAt(h), { y, half } = buttonsAt(block), names = Object.keys(y), px = (v) => v * block; assert.ok(names.includes("allow") && names.includes("deny")); assert.ok(px(half * 2) >= PRESS);
  for (let i = 1; i < names.length; i++) assert.ok(px(y[names[i - 1]] - y[names[i]] - half * 2) >= REST - 1e-6, `${names[i - 1]} and ${names[i]}`);
  assert.ok(px(2 - y.allow - half) >= REST, "away from the lamp of Stop"); assert.ok(y.deny - half > 0, "above the sand"); assert.equal(names[0], "allow"); assert.equal(names.at(-1), "deny");
});
test("Always is on the post only where there is room for three", () => { assert.deepEqual(Object.keys(buttonsAt(blockAt(600)).y), ["allow", "deny"]); assert.deepEqual(Object.keys(buttonsAt(blockAt(1117)).y), ["allow", "always", "deny"]); });
test("a chest before the post hides none of them", () => { for (const h of [900, 1000, 1117]) { const { y, half } = buttonsAt(blockAt(h), 0.35); assert.ok(y.deny - half >= TOP - 0.02, `${h}`); assert.ok((y.allow - y.deny - half * 2) * blockAt(h) >= REST - 1e-6); } const low = buttonsAt(blockAt(600), 0.35); assert.ok(low.aside > 0.1 && low.aside < 0.3, "in a low window they step aside"); assert.equal(buttonsAt(blockAt(600), 0).aside, 0); });
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0), ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test("what is risky about a request, and why a call failed, can be read on the wood", () => { for (const kind of ["warn", "bad"]) for (const wood of ["#5c3d22", "#644428", "#54371e"]) assert.ok(ratio(COLORS[kind], wood) >= 7, `${kind} on ${wood}: ${ratio(COLORS[kind], wood).toFixed(1)}`); });
