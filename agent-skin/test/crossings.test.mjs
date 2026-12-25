// The ways into the worlds: each theme has one of its own, and those of the blocks and of the coast keep to the rules of their games.   node --test test/crossings.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { readFile } from "node:fs/promises";
import { aimed, aims, ENTERS, IN, LANDS, STRAIGHT, TAKES } from "../src/engine/crossing/aim.js";
import { tiling } from "../src/engine/crossing/blocks.js";
import { AT, compose, EYE, FOV, LEFT, SHIFT } from "../src/themes/pixel/coast.js";
import { due } from "../src/engine/crossing/turn.js";
import { layout } from "../src/themes/encore/places.js";
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8"), dice = (n) => () => { n = (Math.imul(n | 0, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; };

test("every theme has a way in of its own, the grains are only for one that is not named", async () => {
  const [main, list] = await Promise.all([read("main.js"), read("engine/crossing/variants.js")]), themes = [...main.slice(main.indexOf("const THEMES = {")).split("\n")[0].matchAll(/"?([\w-]+)"?: (?:async )?\(\)/g)].map((m) => m[1]).filter((n) => n !== "rpg") /* the first of all, no longer offered */, named = Object.fromEntries(/VARIANTS = \{(.*)\}/.exec(list)[1].split(",").map((x) => x.split(":").map((y) => y.trim().replaceAll('"', ""))).map(([a, b = a]) => [a, b]));
  assert.ok(themes.length >= 10, `${themes}`); for (const t of themes) assert.ok(named[t] && named[t] !== "motes", t); assert.ok(named.motes);
});
test("no way in shows a photograph of the new world as if it were the world", async () => {
  const [main, next, stage] = await Promise.all([read("main.js"), read("next.js"), read("engine/crossing/stage.js")]);
  for (const n of ["abyss", "blocks", "car", "encore", "kitchen", "pixel", "season", "tower", "town", "tree"]) { // what takes no pictures of it all the time may only take its light, and has to leave the world behind it to be seen
    const code = await read(`engine/crossing/${n}.js`), wants = /wants: "(\w+)"/.exec(code)?.[1] ?? "live"; assert.ok(["live", "light", "nothing"].includes(wants), n); if (wants !== "live") assert.ok(!/(blurred|Level)\(next\b/.test(code), `${n} draws the new world itself`); }
  assert.match(stage, /act\.wants \?\? "live"/); assert.match(next, /await steady\(cross\.covered\); page\.drew = \(\) => cross\.look/, "it plays before anything opens, and is seen as it is at every moment"); assert.match(main, /page\.drew\?\.\(\)/);
});
test("the pieces of glass fill the well without a gap, each falls straight to its place, and no row is full before the open column is", () => {
  const rnd = dice(7); for (let i = 0; i < 400; i++) {
    const W = 6 + (i % 21), H = 9, open = i % 3 ? 1 + (i % (W - 2)) : -1, list = tiling(W, H, rnd, open), g = Array.from({ length: H }, () => Array(W).fill(null));
    for (const p of list) { assert.ok(p.cells.length > 1, "a piece of the game"); for (const [a, b] of p.cells) { const x = p.x + a, y = p.y + b; assert.ok(x >= 0 && x < W && y >= 0 && y < H && x !== open && !g[y][x], `${W} wide: ${x}, ${y}`); for (let k = y + 1; k < H; k++) assert.ok(!g[k][x], "nothing lies above it yet"); } for (const [a, b] of p.cells) g[p.y + b][p.x + a] = p; }
    for (const row of g) { assert.equal(row.filter(Boolean).length, open < 0 ? W : W - 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const q of [g[y][x + 1], g[y + 1]?.[x]]) if (g[y][x] && q && q !== g[y][x]) assert.ok(q.look !== g[y][x].look || q.look === "read", "two pieces that touch have two colours");
  }
});
test("the land stands before the coast is made into triangles, so its way in can build it up", () => {
  const stub = [0, 0, 0, 0]; for (const seed of [1, 3, 77]) { let world = null, steps = 0; for (const v of compose(seed, { flat: () => stub, place: () => stub })) { steps++; if (v?.world) { world = v.world; break; } } assert.ok(world && steps < 40, `${steps}`); assert.ok(world.get(0, 2, -1) && world.get(6, -1, 0) && !world.get(6, 2, 0), "the rock with the words, sand before it, air above"); }
  assert.ok(FOV > 40 && SHIFT > 0 && LEFT > 0.5 && EYE.z > 7.2 && AT.hand);
});
test("on a fast screen the way draws an even 60 or so, and no picture is left out on one of 60, 75 or 90", () => {
  const rate = (hz, shake = 0) => { const rnd = dice(5); let last = 0, n = 0; for (let i = 1; i <= hz; i++) { const now = (i * 1000) / hz + (rnd() - 0.5) * shake; if (due(now - last)) { n++; last = now; } } return n; };
  assert.deepEqual([60, 75, 90, 120, 144].map((hz) => rate(hz)), [60, 75, 90, 60, 72]); assert.equal(rate(60, 5), 60, "also when the turns do not come quite evenly");
});
test("the first picture of the new world waits until the old one is covered, and a way that breaks off holds nobody up", async () => {
  const [next, index, worker] = await Promise.all([read("next.js"), read("engine/crossing/index.js"), read("engine/crossing/worker.js")]); assert.match(next, /await covered; page\.behind = true/); assert.match(index, /covered: within\(covered, HOLD\)/); assert.match(index, /for \(const r of heard\.values\(\)\) r\(null\)/); assert.match(worker, /state\.a >= 1\) \{ full = true; postMessage\(\{ type: "covered" \}\)/);
});
test("the television of the club has its glass where the words lie", () => { for (const w of [1000, 1728, 2600]) { const { glass: [a, b, c, d], W, H } = layout(w, 1117); assert.ok(a >= 0 && b >= 0 && c > a + W * 0.3 && d > b + H * 0.3 && c <= W && d <= H); } });
test("the long piece is moved over the open column until the cabinet is ready: small quick moves with short rests, always near the gap, never the same twice", () => {
  const seen = new Set(); for (let seed = 1; seed <= 60; seed++) for (let turn = 0; turn < 6; turn++) {
    const list = aims(seed, turn, 15); seen.add(JSON.stringify(list.slice(0, 8))); assert.ok(list[0].at >= IN + ENTERS && list[0].at < IN + ENTERS + 0.15, "it does not stand still when it is in"); assert.deepEqual(aims(seed, turn, 15), list, "picture and sound get the same list"); assert.deepEqual(aims(seed, turn, 5), list.filter((m) => m.at < 5));
    let x = 0, home = IN + ENTERS; list.forEach((m, i) => { const next = list[i + 1]; if (next) assert.ok(next.at - m.at >= TAKES[m.kind] && next.at - m.at < 0.7, `${next.at - m.at}: one move at a time, no long rest`); if (m.kind === "step") x += m.by; assert.ok(Math.abs(x) <= 2); if (!x) home = m.at; assert.ok(m.at - home < 2, "it keeps coming back over the gap"); });
    for (const kind of ["step", "turn"]) assert.ok(list.some((m) => m.kind === kind)); const end = aimed(list, 99); assert.ok(Number.isInteger(+end.x.toFixed(6)) && Number.isInteger(+end.angle.toFixed(6)));
  }
  assert.equal(seen.size, 360); assert.ok(STRAIGHT < LANDS && LANDS <= 0.3, "it lies within a beat, however long the wait was"); assert.deepEqual(aimed(aims(3, 1), 0), { x: 0, angle: 0 });
});
