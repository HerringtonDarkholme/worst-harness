// The files of a page in several files: what is read when, how far it is, and what happens when the line breaks.   node --test test/files.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { createFiles } from "../src/engine/files.js";
const LIST = { one: [["c/one-1.js", 10], ["a/m-1.glb", 30], ["a/late-1.webp", 100, "later"], ["a/wide-1.webp", 60, "(wide)"], ["a/tall-1.webp", 60, "(tall)"]], two: [["c/one-1.js", 10], ["c/two-1.js", 5]] };
const line = (fails = {}) => { const asked = []; return { asked, get: async (url) => { asked.push(url); if (fails[url]-- > 0) throw new TypeError("no line"); const size = Object.values(LIST).flat().find(([u]) => u === url)[1]; return new Response(new ReadableStream({ start(c) { for (let i = 0; i < size; i++) c.enqueue(new Uint8Array([i])); c.close(); } })); } }; };
const fits = (q) => q === "(wide)";
test("only what the first picture needs, in a window of this shape, and each file once", async () => {
  const l = line(), f = createFiles(LIST, { get: l.get, fits }), way = [], el = { style: { setProperty: (k, v) => way.push(+v) } }; f.show(el); assert.equal(f.left("one"), 100); const a = f.need("one"), b = f.need("one"); assert.equal(a, b); await a;
  assert.deepEqual(l.asked.sort(), ["a/m-1.glb", "a/wide-1.webp", "c/one-1.js"]); assert.equal(f.left("one"), 0); assert.equal(way[0], 0); assert.equal(way.at(-1), 1); for (let i = 1; i < way.length; i++) assert.ok(way[i] >= way[i - 1], "it never goes back");
  assert.equal((await f.bytes("a/m-1.glb")).length, 30); assert.deepEqual([...(await f.bytes("a/m-1.glb")).slice(0, 3)], [0, 1, 2]); await f.need("two"); assert.equal(l.asked.filter((u) => u === "c/one-1.js").length, 1);
});
test("a line that breaks is tried again, and then it says what is missing", async () => {
  const l = line({ "c/two-1.js": 2 }), f = createFiles(LIST, { get: l.get, fits }); await f.need("two"); assert.equal(l.asked.filter((u) => u === "c/two-1.js").length, 3);
  const bad = createFiles(LIST, { get: async () => new Response("", { status: 404 }), fits }); await assert.rejects(bad.need("two"), /(one|two)\.js could not be read \(404\)/); assert.equal(bad.left("two"), 15); await new Promise((r) => setTimeout(r)); await assert.rejects(bad.need("two"), /404/, "asked anew the next time");
});
test("a damaged file is asked for again, past the store of the browser", async () => {
  let n = 0; const ways = [], cut = (bytes) => new Response(new Uint8Array(bytes)), f = createFiles({ one: [["a/m-1.glb", 30]] }, { fits, get: async (u, o) => { ways.push(o.cache); return cut(n++ ? 30 : 12); } }); const way = [], el = { style: { setProperty: (k, v) => way.push(+v) } }; f.show(el);
  await f.need("one"); assert.deepEqual(ways, [undefined, "reload"]); assert.equal((await f.bytes("a/m-1.glb")).length, 30); assert.equal(way.at(-1), 1);
  await assert.rejects(createFiles({ one: [["c/x-1.js", 30]] }, { fits, get: async () => cut(31) }).need("one"), /x\.js could not be read \(31 of 30 bytes\)/); let k = 0; const later = createFiles({ one: [["a/l-1.glb", 5, "later"]] }, { fits, get: async () => cut(k++ ? 5 : 3) }); assert.equal((await later.bytes("a/l-1.glb")).length, 5, "one that a theme takes later as well");
});
test("a line that says nothing any more is given up, and tried again", async () => {
  let n = 0; const dead = (signal) => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(4)); signal.addEventListener("abort", () => c.error(signal.reason)); } })), f = createFiles({ one: [["c/x-1.js", 9]] }, { fits, silent: 60, get: async (u, { signal }) => (n++ ? new Response(new Uint8Array(9)) : dead(signal)) });
  await f.need("one"); assert.equal(n, 2); await assert.rejects(createFiles({ one: [["c/x-1.js", 9]] }, { fits, silent: 30, get: (u, { signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason))) }).need("one"), /x\.js could not be read \(no answer\)/);
});
test("a page that pays for every byte says when something may be read ahead", async () => {
  const l = line({}), f = createFiles({ one: [["a/x-1.webp", 10], ["a/y-1.webp", 10, "later"]], two: [["a/z-1.webp", 10]] }, { get: async (u) => (asked.push(u), new Response(new Uint8Array(10))), fits }), asked = [], may = {}, tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
  Object.defineProperty(f, "quick", { value: true }); f.until = (what) => new Promise((yes) => { may[what] = yes; }); f.ahead("one", () => "two"); await tick(3200); assert.deepEqual(asked, []); may.next(); await tick(); assert.deepEqual(asked, ["a/z-1.webp"]); may.later(); await tick(); assert.deepEqual(asked, ["a/z-1.webp", "a/y-1.webp"]);
  f.ahead("one", () => "two"); await tick(3200); f.need("one"); await tick(); may.next(); await tick(); assert.deepEqual(asked, ["a/z-1.webp", "a/y-1.webp", "a/x-1.webp"], "somebody has gone on meanwhile, so that call is over");
});
