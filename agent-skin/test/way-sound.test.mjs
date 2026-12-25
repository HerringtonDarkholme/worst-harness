// The sounds of the ways into a world.   node --test test/way-sound.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { render, WAYS } from "../src/engine/crossing/tones.js";
const RATE = 24000, most = (x, a = 0, b = x.length) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); return m; };
test("every way begins and ends in silence, never clips, goes round without a jump, and is another one each time", () => {
  for (const name of Object.keys(WAYS)) { let was = null; for (const seed of [3, 4, 977]) {
    const { way, end, from, to, fade } = render(name, { seed, turn: seed, rate: RATE }); assert.ok(from > 0.9 && to - from > 5, "it lasts for as long as it must"); assert.ok(fade > 0 && fade < 0.6);
    for (const x of [...way, ...end]) { assert.ok(x.every(Number.isFinite), name); const m = most(x); assert.ok(m > 0.02 && m < 0.6, `${name}: ${m}`); }
    for (const x of way) { assert.ok(most(x, 0, 4) < 0.02); const a = Math.round(from * RATE), b = Math.round(to * RATE); assert.ok(b <= x.length); const step = Math.abs(x[b - 1] - x[a]), near = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(x[a + i + 1] - x[a + i]))); assert.ok(step < Math.max(near * 2.5, 0.004), `${name}: ${step}`); }
    for (const x of end) assert.ok(most(x, x.length - 8) < 0.002); if (was) assert.ok(way[0].some((v, i) => Math.abs(v - was[i]) > 0.01), "not the same again"); was = way[0];
  } } assert.equal(render("nowhere"), null);
});
