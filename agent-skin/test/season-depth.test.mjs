// Season One: near things move more than far ones, and everything that depends on the place stands where the shader puts it.   node --test test/season-depth.test.mjs
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import test from "node:test";
const { SKY, REACH, ROOM, HER, THINGS, share, seen, onScreen, moved, createHead } = await import("../src/themes/season/depth.js");
const window_ = (head, w = 1440, h = 900) => { const A = 1672 / 941, a = w / h; return { fit: [a > A ? ROOM : (ROOM * a) / A, a > A ? (ROOM * A) / a : ROOM], head: [head[0] * REACH[0], head[1] * REACH[1]], w, h }; }, run = (head, seconds, at) => { let last; for (let t = 0; t < seconds; t += 1 / 60) last = head.update(1 / 60, at); return { ...last }; };

test("a thing is seen where its button stands, at every position of the head", () => {
  for (const [place, { at: [a, b, c, d], depth }] of Object.entries(THINGS)) for (const head of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const [w, h] of [[1440, 900], [1280, 720], [2000, 900]]) {
    const eye = window_(head, w, h), wall = depth - 0.12, depths = (x, y) => (x >= a && x <= c && 1 - y >= b && 1 - y <= d ? depth : wall), [l, t] = onScreen([a, b], depth, eye), [r, u] = onScreen([c, d], depth, eye);
    const asked = (sx, sy) => seen(depths, [(sx / w - 0.5) * eye.fit[0] + 0.5, (0.5 - sy / h) * eye.fit[1] + 0.5], eye.head)[2]; // as the shader does, for one point of the window
    for (const [x, y] of [[l + 1.5, t + 1.5], [r - 1.5, u - 1.5], [(l + r) / 2, (t + u) / 2]]) assert.ok(Math.abs(asked(x, y) - depth) < 0.01, `${place} ${w}x${h} ${head}: inside, ${asked(x, y)}`);
    for (const [x, y] of [[l - 1.5, (t + u) / 2], [r + 1.5, (t + u) / 2], [(l + r) / 2, t - 1.5]]) assert.ok(asked(x, y) < depth - 0.004, `${place} ${w}x${h} ${head}: outside, ${asked(x, y)}`);
  }
});
test("the depth of the things to click is the one in the picture of depths", () => {
  const list = readFileSync(new URL("../art/season/depth.mjs", import.meta.url), "utf8"), lamp = /\["lamp", (\[\[1306.*?\]\]), ([\d.]+)\]/.exec(list); assert.equal(Number(lamp[2]), THINGS.street.depth);
});
test("with the pointer the near things go 2.5 to 3.5 % of the window from one side to the other, the sky hardly at all, Claude between the two", () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [2000, 900]]) { const way = (d) => (0.76 * (moved(d, window_([-1, 0], w, h))[0] - moved(d, window_([1, 0], w, h))[0])) / w; assert.ok(way(1) > 0.025 && way(1) < 0.035, `${w}x${h}: ${way(1)}`); assert.ok(way(0) < 0.003); assert.ok(way(HER) > way(THINGS.street.depth) && way(HER) < way(1)); }
});
test("the window never looks past the edge of the painting", () => { for (const k of [0, 1]) assert.ok(REACH[k] <= (1 - ROOM) / 2, `${REACH[k]} of ${(1 - ROOM) / 2}`); assert.equal(share(1), 1); assert.equal(share(0), SKY); });
test("the head starts softly, arrives, and only wanders a little by itself", () => {
  const head = createHead(); run(head, 5, { x: 0, y: 0 }); const steps = []; let was = head.x, idle = 0; for (let t = 0; t < 90; t += 1 / 60) { head.update(1 / 60, { x: 0, y: 0 }); steps.push(Math.abs(head.x - was)); was = head.x; idle = Math.max(idle, Math.abs(head.x), Math.abs(head.y)); }
  assert.ok(idle > 0.08 && idle < 0.25, `wandering: ${idle}`); assert.ok(Math.max(...steps) < 0.0025, `a step of it: ${Math.max(...steps)}`);
  const go = []; was = head.x; for (let k = 0; k < 240; k++) { head.update(1 / 60, { x: 1, y: -1 }); go.push(head.x - was); was = head.x; } assert.ok(go[0] < 0.005, `the first step: ${go[0]}`); assert.ok(Math.max(...go) < 0.025, `the largest: ${Math.max(...go)}`); assert.ok(head.x > 0.5 && head.x <= 1 && head.y < -0.5 && head.y >= -1);
});
test("with reduced motion nothing moves, and under the hand it stands still", () => {
  const still = createHead({ still: true }); assert.deepEqual(run(still, 5, { x: 1, y: 1 }), { x: 0, y: 0 }); const head = createHead(); run(head, 3, { x: 1, y: 0 }); run(head, 1, { x: 1, y: 0, hold: true }); const a = head.x; run(head, 5, { x: -1, y: 0, hold: true }); assert.equal(head.x, a);
});
