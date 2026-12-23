// The name tags on the screen in the dash of the car: never over each other, each large enough to click.   node --test test/tags.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { aim, createTags, LEAST } from "../src/themes/cockpit/tags.js";
const hit = (a, b) => Math.abs(a.tx - b.tx) < (a.w + b.w) / 2 - 0.01 && Math.abs(a.ty - b.ty) < (a.h + b.h) / 2 - 0.01;
for (const [W, H, n] of [[498, 278, 6], [498, 278, 3], [310, 172, 2], [1240, 690, 6]]) test(`${n} cars on ${W} x ${H}: thirty seconds of driving`, () => {
  const tags = createTags(), area = { x0: 3, y0: 3, x1: W - 3, y1: H * 0.76 }, block = { x0: 0, y0: 0, x1: W * 0.2, y1: H * 0.15 }; let seed = 5, gone = 0, jump = 0, last = new Map(); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cars = Array.from({ length: n }, (_, i) => ({ id: i, x: rnd() * W, y: H * (0.2 + rnd() * 0.5), to: [rnd() * W, H * 0.3] }));
  for (let f = 0; f < 1800; f++) {
    for (const c of cars) { if (rnd() < 0.0012) c.to = [W * (0.2 + rnd() * 0.7), H * (0.2 + rnd() * 0.5)]; c.x += (c.to[0] - c.x) * 0.02; c.y += (c.to[1] - c.y) * 0.02; } const items = tags.lay(1 / 60, cars.map((c) => ({ id: c.id, x: c.x, y: c.y, r: W * 0.03, w: Math.max(LEAST, W * 0.24), h: Math.max(LEAST, H * 0.16), edge: null })), area, [block]), seen = items.filter((i) => !i.hidden);
    for (let i = 0; i < seen.length; i++) { const p = seen[i]; assert.ok(p.tx - p.w / 2 >= area.x0 - 0.1 && p.tx + p.w / 2 <= area.x1 + 0.1 && p.ty - p.h / 2 >= area.y0 - 0.1 && p.ty + p.h / 2 <= area.y1 + 0.1, "outside"); for (let j = i + 1; j < seen.length; j++) assert.ok(!hit(p, seen[j]), `frame ${f}: ${p.id} on ${seen[j].id}`); assert.equal(aim(items, p.tx, p.ty).id, p.id); if (last.has(p.id) && Math.hypot(last.get(p.id)[0] - p.tx, last.get(p.id)[1] - p.ty) > W * 0.05) jump++; last.set(p.id, [p.tx, p.ty]); }
    gone += items.length - seen.length;
  }
  assert.ok(gone < 1800 * n * 0.02, `hidden too often: ${gone}`); assert.ok(jump < 7 * n, `jumps: ${jump}`);
});
test("a near miss still means the car, a far one means nobody", () => { const c = { id: 1, x: 100, y: 100, r: 5, tx: 300, ty: 40, w: 60, h: 44, edge: null }; assert.equal(aim([c], 120, 104).id, 1); assert.equal(aim([c], 160, 104), null); assert.equal(aim([c], 325, 60).id, 1); });
