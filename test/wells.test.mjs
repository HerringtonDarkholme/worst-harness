// Pieces never lie in one another, whatever comes and goes while others fall
import test from "node:test"; import assert from "node:assert/strict"; import * as THREE from "three"; import { place } from "../src/themes/blocks/glass.js"; import { createWells } from "../src/themes/blocks/wells.js";
const uniforms = () => ({ uGlow: { value: 0 }, uAlpha: { value: 1 }, uDens: { value: 1 }, uCol: { value: new THREE.Color() }, uHeart: { value: new THREE.Vector2() }, uSeed: { value: new THREE.Vector3() } });
const stage = () => ({ wells: [{ name: "main", W: 8, H: 16, x: 0, y: 0, z: 0, s: 1 }, { name: "next 0", W: 3, H: 3, x: 0, y: 0, z: 0, s: 1 }], plan: { gate: { x: 0, y: 0, z: 0, s: 1 } }, glass: { block: (look, cells) => ({ look, cells, w: 1 + Math.max(...cells.map((c) => c[0])), h: 1 + Math.max(...cells.map((c) => c[1])), position: new THREE.Vector3(), u: uniforms(), col: new THREE.Color(), drop() {} }) }, keep() {}, finer() {}, settle() {}, stir() {}, clearing() {}, touch() {} });
test("no piece falls through another, also when one goes out again", () => {
  const kinds = ["Read", "read", "bash", "edit", "search", "words"]; let most = 0;
  for (let run = 0; run < 12; run++) {
    const s = stage(), wells = createWells({ stage: s }); wells.level = 0.5; wells.build?.(); wells.lay?.(); let n = 0; const live = [];
    for (let i = 0; i < 1500; i++) {
      if (i % 40 === 10) { const id = `t${n++}`; if (wells.call(id, kinds[n % kinds.length])) live.push([id, i + 30 + (n % 3) * 25]); } while (live.length && live[0][1] <= i) wells.end(live.shift()[0]);
      if (i % 200 === 150) wells.level = Math.min(0.8, 0.5 + i / 6000); wells.step(1 / 60); const all = [...wells.air, ...wells.settled].filter((p) => p.at === 0); most = Math.max(most, all.length);
      for (const p of wells.air) for (const q of all) if (p !== q && p.at === 0 && p.top === undefined && q.top === undefined && /* top: it waits outside, unseen */ p.cells.some(([a, b]) => q.cells.some(([c, d]) => p.gx + a === q.gx + c && Math.abs((p.y ?? p.gy) + b - (q.y ?? q.gy) - d) < 0.9))) assert.fail(`run ${run}, picture ${i}: ${p.tag ?? p.look} in ${q.tag ?? q.look}`);
    }
  } assert.ok(most > 10, `${most} pieces`);
});
test("a piece stays below the rim as long as there is room for it, also when another one falls there", () => {
  const W = 8, H = 16; for (const [tops, cells, avoid] of [[[15, 14, 15, 13, 12, 13, 15, 14], [[0, 0], [1, 0], [2, 0], [3, 0]], [5, 6]], [[15, 11, 14, 14, 13, 11, 14, 15], [[0, 0], [1, 0], [1, 1], [2, 1]], [4, 5]], [[14, 11, 14, 12, 14, 13, 13, 15], [[0, 0], [1, 0], [2, 0], [3, 0]], [3, 4]]]) {
    const g = Array.from({ length: H + 8 }, () => Array(W).fill(null)); tops.forEach((t, x) => { for (let y = 0; y < t; y++) g[y][x] = 1; });
    for (let n = 0; n < 30; n++) { const c = place(g, W, H, cells, { avoid }); assert.ok(c.y + Math.max(...c.c.map(([, b]) => b)) < H, `${tops}: at ${c.y}`); }
  }
});
