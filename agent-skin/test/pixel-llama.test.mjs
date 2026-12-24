// The seventh animal of Pixel Quest: it comes by chance, as a subagent or by itself, never while somebody waits for an answer, and nobody is told
import assert from "node:assert/strict"; import { readdirSync, readFileSync } from "node:fs"; import test from "node:test"; import * as THREE from "three";
import { ANIMALS, posed, RIBBON } from "../src/themes/pixel/animals.js"; import { Skin } from "../src/themes/pixel/blocks.js"; import { composed, SEATS } from "../src/themes/pixel/coast.js"; import { animalOf, createHerd } from "../src/themes/pixel/herd.js"; import { createStray, DOOR, LUCK, route, scene } from "../src/themes/pixel/stray.js";
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const world = composed(7, new Skin(512)).world;
const pretend = ({ due = false, seed = 5, still = false } = {}) => {
  let made = 0, dropped = 0; const swarms = []; const camera = new THREE.PerspectiveCamera(); camera.position.set(0.94, 1.72, 9.2);
  const stage = { camera, land: { coast: { world } }, blobs: Array.from({ length: 10 }, () => new THREE.Vector4()), spot: (x, y, z) => [700 + x * 50 - z, 600 - y * 50], mover: ({ parts }) => { made++; return { at: new THREE.Matrix4(), pm: Array.from({ length: parts }, () => new THREE.Matrix4()), show: false, stand() {}, touch() {}, drop() { dropped++; } }; }, swarm: () => { let n = 0; const s = { most: 0, begin() { n = 0; }, put() { n++; s.most = Math.max(s.most, n); }, end() {}, get count() { return n; } }; swarms.push(s); return s; } };
  const random = dice(seed), kept = { due: due ? 1e6 : 0 }, stray = createStray({ random, kept }), herd = createHerd({ stage, still, stray, random }), go = (s, more = {}) => { for (let t = 0; t < s; t += 0.05) herd.update(0.05, more); };
  return { herd, stray, kept, go, stage, swarms, get made() { return made; }, get dropped() { return dropped; } };
};
const who = (...l) => l.map(([id, kind]) => ({ id, name: `the ${id}`, kind }));

test("the model fits the shader and the ribbon reads as one ribbon that crosses itself", () => {
  assert.ok(Object.keys(ANIMALS.llama.parts).length <= 8); assert.equal(new Set(RIBBON.map((r) => r.length)).size, 1); const all = RIBBON.join(""); for (const c of "DL") assert.ok(all.includes(c));
  const seen = new Set(), cells = RIBBON.map((r) => [...r]), walk = [[0, cells[0].indexOf("D")]]; while (walk.length) { const [y, x] = walk.pop(), k = `${y},${x}`; if (seen.has(k) || !cells[y]?.[x] || cells[y][x] === ".") continue; seen.add(k); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) walk.push([y + a, x + b]); }
  assert.equal(seen.size, all.replaceAll(".", "").length, "one piece"); assert.ok(RIBBON.some((r) => /\.DDL\./.test(r)) && RIBBON.some((r) => /\.LDD\./.test(r)), "dark runs over, light under");
});
test("it is a little animal among the others: a body like the sheep's, a cloth over the middle of it, and the mouth reaches the grass", () => {
  const box = (kind, pose, only) => { const at = posed(kind, pose), b = new THREE.Box3(), v = new THREE.Vector3(); for (const [n, part] of Object.entries(ANIMALS[kind].parts)) if (!only || only === n) for (const [x, y, z, w, h, d] of part.boxes) for (let i = 0; i < 8; i++) b.expandByPoint(v.set(x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)).divideScalar(16).applyMatrix4(at[n])); return b; }, stand = ANIMALS.llama.poses.stand;
  const all = box("llama", stand), top = all.max.y; assert.ok(top > 1.5 && top < 1.72, `${top}`); assert.ok(Math.abs(all.min.y) < 0.01); assert.ok(Math.abs(ANIMALS.llama.tall - top) < 0.1); for (const k of ["dog", "cat", "pig", "hen", "sheep"]) assert.ok(top > box(k, ANIMALS[k].poses.stand).max.y + 0.2, k);
  const wool = ANIMALS.llama.parts.body.boxes[0], cloth = ANIMALS.llama.parts.body.boxes.find((b) => b[7]?.fine), sheep = ANIMALS.sheep.parts.body.boxes[0]; assert.ok(wool[5] <= sheep[5] && wool[3] <= sheep[3]); assert.ok(cloth[5] / wool[5] > 0.45 && cloth[5] / wool[5] < 0.6); assert.ok(cloth[1] > wool[1] + wool[4] * 0.35, "wool below it");
  const p = pretend(); p.herd.come(); const a = p.herd.odd; a.wild = [["graze", 6], [...DOOR, -1.57]]; a.left = 0; a.state = "wild"; p.go(5.5, { on: true }); const v = new THREE.Vector3(), jaw = Object.keys(ANIMALS.llama.parts).indexOf("jaw"), low = Math.min(...ANIMALS.llama.parts.jaw.boxes.flatMap(([x, y, z, w, h, d]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => v.set(x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)).divideScalar(16).applyMatrix4(a.mover.pm[jaw]).y))); assert.ok(Math.abs(low) < 0.1, `mouth ${low}`);
});
test("nobody can tell when: not in the first minutes, never at the same time, but it does come", () => {
  const times = Array.from({ length: 80 }, (_, i) => { const luck = createStray({ random: dice(i * 7919 + 3), kept: { due: 0 } }); luck.luck.reset(); let t = 0; while (t < 12 * 3600 && !luck.update(1, { quiet: true, alone: true })) { t++; if (t % 240 === 0) luck.turn(); } return t; }).sort((a, b) => a - b);
  assert.ok(times[0] >= LUCK.still, `${times[0]}`); assert.ok(times[40] > 20 * 60 && times[40] < 4 * 3600, `half: ${times[40]}`); assert.ok(times[79] < 12 * 3600); assert.ok(times[70] - times[10] > 40 * 60, "spread");
});
test("a new subagent whose work says nothing about its animal may be it; it behaves like the others", () => {
  const p = pretend({ due: true }); assert.equal(p.made, 8, "not made before"); p.herd.set(who(["a", "Explore"], ["b", "code-review"])); assert.equal(p.herd.odd, null, "fixed kinds stay what they are"); assert.ok(p.kept.due);
  p.herd.set(who(["a", "Explore"], ["b", "code-review"], ["c", "weaver"], ["d", "tinker"])); const a = p.herd.odd; assert.equal(a.id, "c"); assert.equal(p.herd.animals.filter((x) => x.kind === "llama").length, 1); assert.ok(p.herd.animals.some((x) => x.id === "d" && x.kind !== "llama")); p.go(14);
  assert.equal(a.state, "seat"); assert.deepEqual([a.x, a.z].map((v) => +v.toFixed(1)), [SEATS.llama[0], SEATS.llama[2]].map((v) => +v.toFixed(1))); assert.equal(p.herd.tags.find((t) => t.id === "c").text, "the c"); assert.ok(!/llama/i.test(JSON.stringify(p.herd.tags)));
  const [x, y] = p.stage.spot(a.x, a.y + 1, a.z); assert.equal(p.herd.at(x, y).id, "c"); assert.ok(a.facing < -0.5, "it looks at you while it shows its side"); for (let i = 0; i < 1500; i++) { p.herd.update(0.1); assert.equal(a.bite, 0); }
  p.herd.set(who(["a", "Explore"], ["b", "code-review"], ["c", "weaver"], ["d", "tinker"], ["e", "docs"])); assert.notEqual(p.herd.animals.find((x) => x.id === "e").kind, "sheep", "its place is taken"); assert.equal(p.herd.come(), false, "never two");
  p.herd.fail("c"); p.herd.set(who(["a", "Explore"])); assert.equal(p.herd.odd.id, "c", "one that failed stays a little"); p.go(20); assert.equal(p.herd.odd, null); p.herd.set(who(["a", "Explore"], ["f", "weaver"])); assert.equal(p.herd.odd, null, "once, not again"); assert.equal(p.herd.animals.find((x) => x.id === "f").kind, animalOf("weaver"));
});
test("six at once with it, everybody has a place; a session that is opened again does not bring it", () => {
  const p = pretend({ due: true }), six = who(["a", "w1"], ["b", "w2"], ["c", "w3"], ["d", "w4"], ["e", "w5"], ["f", "w6"]); p.herd.set(six); p.go(1); assert.equal(p.herd.animals.filter((a) => a.id).length, 6); assert.equal(p.herd.animals.find((a) => a.own && a.kind === "sheep").id, null);
  const q = pretend({ due: true }); q.herd.set(six, true); assert.equal(q.herd.odd, null);
});
test("by itself: out from behind the rock, its side, then its face, and back; it never sets out while somebody waits or works for you", () => {
  const p = pretend(), on = { on: true }; p.kept.due = 5; p.go(60, { on: true, waiting: true }); assert.equal(p.herd.odd, null); p.go(60, { on: false }); assert.equal(p.herd.odd, null, "not before the start"); p.herd.set(who(["a", "Explore"])); p.go(60, on); assert.equal(p.herd.odd, null, "not beside a subagent"); p.herd.set([]); for (let t = 0; t < 8 && !p.herd.odd; t += 0.05) p.herd.update(0.05, on);
  const a = p.herd.odd; assert.ok(a && a.id === null); assert.ok(a.x < 7.1); const seen = [], free = p.herd.animals.filter((x) => !x.own); let near = 9; for (let t = 0; t < 200 && p.herd.odd; t += 0.05) { p.herd.update(0.05, on); if (a.act && seen.at(-1) !== a.act) seen.push(a.act); if (p.herd.odd) assert.equal(a.y, 1); if (a.state === "walk") assert.equal(a.bite, 0, "nobody walks with the nose in the grass"); if (a.act === "chew") assert.ok(Math.abs(a.facing) > 0.9); if (a.x > 8) near = Math.min(near, ...free.map((f) => Math.hypot(f.x - a.x, f.z - a.z))); }
  assert.equal(p.herd.odd, null, "it is gone again"); assert.ok(seen.indexOf("stand") < seen.indexOf("look") && seen.indexOf("look") < seen.indexOf("chew"), seen.join()); assert.ok(near > 0.75, `${near}`); p.kept.due = 99; p.herd.set(who(["z", "weaver"])); assert.equal(p.herd.odd.id, "z"); p.go(12, on); assert.ok(a.down < 0.01 && a.act === ""); p.herd.set([]); p.go(12, on); assert.equal(p.herd.odd, null); assert.equal(p.herd.tags.length, 0); assert.equal(p.stage.blobs[8].w, 0);
});
test("somebody asks while it is there: it stands still until that is answered, and goes on", () => {
  const p = pretend(), on = { on: true }; assert.ok(p.herd.come()); p.go(3, on); const a = p.herd.odd, x = a.x; p.go(30, { on: true, waiting: true }); assert.equal(a.x, x); p.go(1, on); assert.ok(a.x > x); p.go(300, on); assert.equal(p.herd.odd, null);
});
test("a subagent comes while it is out: it goes home soon, and that one is another animal", () => {
  const p = pretend(), on = { on: true }; p.herd.come(); p.go(8, on); p.kept.due = 99; p.herd.set(who(["a", "weaver"])); assert.notEqual(p.herd.animals.find((a) => a.id === "a").kind, "llama"); p.go(30, on); assert.equal(p.herd.odd, null); assert.ok(p.kept.due > 0);
});
test("it spits sometimes, not always, once, to the side; the drops are gone soon", () => {
  const all = Array.from({ length: 200 }, (_, i) => scene(dice(i * 31 + 1)).filter(([n]) => n === "spit").length), some = all.filter(Boolean).length; assert.ok(some > 40 && some < 120, `${some}`); assert.ok(Math.max(...all) === 1);
  const p = pretend(), on = { on: true }; p.herd.come(); const a = p.herd.odd; a.wild = [["look", 1], ["aside", 0.9], ["spit", 1.1], ["look", 5], [...DOOR, -1.57]]; a.left = 0; a.state = "wild"; p.go(2.6, on); assert.equal(p.swarms[0].most, 5); p.go(3, on); assert.equal(p.swarms[0].count, 0);
});
test("on every coast there is a way for it, over the grass", () => {
  let ways = 0; for (let s = 1; s <= 10; s++) { const w = composed(s * 977 + 5, new Skin(512)).world, p = pretend({ seed: s }); p.stage.land.coast.world = w; if (p.herd.come()) { ways++; const l = p.herd.odd.wild.filter((x) => typeof x[0] === "number"); assert.deepEqual(l.at(-1).slice(0, 2), DOOR); } } assert.ok(ways >= 9, `${ways}`);
  assert.equal(route(() => false), null); for (let i = 0; i < 20; i++) assert.ok(Math.abs(route(() => true, dice(i), (x) => Math.abs(x - 9.8)).stops.at(-1)[0] - 9.8) < 0.2, "where the blanket is free");
});
test("reduced motion: it stands there a while, and is gone; a new coast ends the walk; the theme takes it away", () => {
  const p = pretend({ still: true }), on = { on: true }; assert.ok(p.herd.come()); p.go(1, on); const a = p.herd.odd, at = a.mover.at.clone(), head = a.mover.pm[2].clone(); assert.ok(a.x > 8.5); p.go(40, on); assert.ok(a.mover.at.equals(at) && a.mover.pm[2].equals(head)); p.go(25, on); assert.equal(p.herd.odd, null);
  const q = pretend(); q.herd.come(); q.go(6); q.herd.settle(); assert.equal(q.herd.odd, null); q.herd.dispose(); assert.equal(q.dropped, 9);
});
test("nobody is told: the word stands in no text, only in the names of the code", () => {
  const dir = new URL("../src/themes/pixel/", import.meta.url); for (const f of readdirSync(dir).filter((n) => n.endsWith(".js") && !["animals.js", "herd.js", "stray.js", "coast.js"].includes(n))) assert.doesNotMatch(readFileSync(new URL(f, dir), "utf8"), /llama/i, f);
});
test("a subagent for anything may be the rare one too", () => { const p = pretend({ due: true }); p.herd.set(who(["a", "general-purpose"])); assert.ok(p.herd.odd, "most subagents are of this kind"); });
