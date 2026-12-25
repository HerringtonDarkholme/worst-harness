import test from "node:test"; import assert from "node:assert/strict"; import { createGlide } from "../src/engine/glide.js";
const sheet = { height: 1000 }, line = 20, of = Array.from({ length: 30 }, (_, i) => ({ id: i })), text = (n, more = {}) => ({ sheet, scrolled: 0, places: Array.from({ length: n }, (_, i) => [of[i], 0, 1000 - (n - i) * line]), ...more });
const run = (g, t, n, o = {}) => { let far = 0; for (let i = 0; i < n; i++) { g.update(1 / 60, { text: t, top: 100, high: 1000, line, ...o }); far = Math.max(far, Math.abs(g.up)); } return far; };
const same = (t, places) => { t.places = places; return t; };
test("a new line pushes the words up softly: no jump, there after a quarter of a second", () => {
  const g = createGlide(), t = text(5); run(g, t, 3); assert.equal(g.up, 0); same(t, text(6).places); g.update(1 / 60, { text: t, top: 100, high: 1000, line }); assert.ok(g.up > 15 && g.up <= 20, `${g.up}`); let last = g.up; for (let i = 0; i < 15; i++) { g.update(1 / 60, { text: t, top: 100, high: 1000, line }); assert.ok(g.up <= last && last - g.up < 5); last = g.up; } assert.ok(g.up < 1.2, `${g.up}`); run(g, t, 40); assert.equal(g.moving, false);
});
test("many lines at once: never more than two lines behind", () => { const g = createGlide(), t = text(5); run(g, t, 3); for (let n = 6; n < 20; n++) { same(t, text(n).places); assert.ok(run(g, t, 1) <= 2 * line + 0.01); } same(t, text(30).places); assert.ok(run(g, t, 1) <= 2 * line + 0.01); });
test("a line that goes in the middle moves only what stands above it, and a click hits what is drawn", () => {
  const g = createGlide(), t = text(6), o = { text: t, top: 100, high: 1000, line }; g.update(1 / 60, o); const [a, b, , d, e, f] = t.places, down = ([x, n, y]) => [x, n, y + line]; same(t, [down(a), down(b), d, e, f]); g.update(1 / 60, o); assert.ok(g.up < -15 && g.low === 0); assert.ok(Math.abs(g.back(b[2] + 100 + line + g.up) - (b[2] + 100 + line)) < 0.01); assert.equal(g.back(e[2] + 100), e[2] + 100);
});
test("no glide by hand, with another size, with another sheet, at the start and with reduced motion", () => {
  for (const [name, change, o] of [["hand", (t) => { t.scrolled = 1; }, {}], ["size", () => {}, { line: 24 }], ["still", () => {}, { still: true }]]) { const g = createGlide(), t = text(5); run(g, t, 3); same(t, text(7).places); change(t); assert.equal(run(g, t, 1, o), 0, name); } const g = createGlide(); run(g, text(5), 2); assert.equal(run(g, text(9), 1), 0, "another sheet");
});
test("the lines of one tool call have no letters to tell them apart: a picture that stands still stays still", () => { const g = createGlide(), c = {}, t = { sheet, scrolled: 0, places: [[c, undefined, 900], [c, undefined, 920], [c, undefined, 940]] }; assert.equal(run(g, t, 9), 0); assert.equal(g.low, 0); });
