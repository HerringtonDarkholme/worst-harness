// Breaks while a theme is built; after a key a longer one.   node --test test/breath.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
const heard = [], here = globalThis.addEventListener; globalThis.addEventListener = (n, f) => heard.push([n, f]); globalThis.parent = { addEventListener: (n, f) => heard.push([n, f]) };
const { breath } = await import("../src/engine/breath.js"); globalThis.addEventListener = here; const busy = (ms) => { const t = performance.now(); while (performance.now() - t < ms); };

test("it stops only when the page has been busy for a while", async () => { await breath(); assert.equal(breath(), null); busy(12); assert.ok(breath() instanceof Promise); });
const press = (key = "a") => heard[1][1]({ key }), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), took = async () => { const t = performance.now(); await breath(); return performance.now() - t; };
test("it hears the keys of this page and of the one around it", () => assert.deepEqual(heard.map(([n]) => n), ["keydown", "keydown"]));
test("after a key it waits until the next one may be there, but not after Enter", async () => { press(); const t = await took(); assert.ok(t >= 110 && t < 400, `${t}`); press(); press("Enter"); assert.ok((await took()) < 60); });
test("who types on and on does not hold it up for good", async () => { await sleep(1050); const end = performance.now() + 2600, first = performance.now(); let went = 0; press(); const keys = setInterval(press, 80); try { await breath(); went = performance.now() - first; while (performance.now() < end) await breath(); } finally { clearInterval(keys); } assert.ok(went > 1300 && went < 2300, `${went}`); });
test("those who waited together all go on, in their order", async () => { await sleep(1050); press(); const order = []; await Promise.all([1, 2, 3].map(async (i) => { await breath(); order.push(i); })); assert.deepEqual(order, [1, 2, 3]); });
