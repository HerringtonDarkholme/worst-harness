// The block of words, with a canvas that only measures: every letter is as wide as 0.6 of its size.   node --test test/text.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
const pen = () => new Proxy({ font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js"), SIZE = { size: [20, 20], page: [1000, 40 + 28.4 * 22] };
const make = (more) => { const t = createText({ ...SIZE, ...more }), see = () => { t.typed = 1e9; t.update(0.01, 0, "", 1); t.update(0.01, 0, "", 1); return t.view; }; return { t, see }; };
const LONG = Array.from({ length: 60 }, (_, i) => `step ${i + 1}`).join("\n"), talk = (t, n = 8) => { for (let i = 0; i < n; i++) t.add("say", `Words ${i}.`); };
const ask = (t) => { t.add("ask", "Allow Bash?", "gate"); t.call({ id: "g", name: "Bash", detail: LONG, state: "ask" }); t.add("dim", "How to answer.", "gate"); };

for (const [name, more] of [["a plain block", {}], ["a board of flaps", { flaps: 4 }]]) {
  test(`${name}: Ctrl+O on a request starts at its beginning`, () => {
    const { t, see } = make(more); talk(t); ask(t); see(); const above = 16; /* eight lines with a gap after each one */ t.unfold(); const v = see(); assert.ok(v.total > 60, "the whole command is there"); assert.ok(v.from > 0 && v.from <= above, `${v.from}`); assert.ok(v.total - v.from >= 62, `it begins with the question: ${JSON.stringify(v)}`); assert.ok(v.total - v.from <= 64 + 4);
    t.scroll(-1e9); assert.equal(see().from + see().n >= see().total, true, "its end can be reached"); t.unfold(); const shut = see(); assert.ok(shut.from + shut.n >= shut.total - 4, "closed again, all of it is in sight");
  });
  test(`${name}: only the request on it (a board that shows nothing else meanwhile)`, () => { const { t, see } = make(more); talk(t); ask(t); t.only = "all"; see(); t.unfold(); const v = see(); assert.equal(v.from, 0); assert.ok(v.total > 60); });
}
test("a long call that is opened starts at its beginning, by a click and with Ctrl+O", () => {
  for (const id of ["c", undefined]) { const { t, see } = make(); talk(t); t.call({ id: "c", name: "Bash", detail: LONG, state: "ok", note: "" }); const was = see(); assert.equal(was.from + was.n, was.total); t.unfold(id); const v = see(); assert.equal(v.total - v.from, 41, "its first row is the first in sight: 40 rows and the count of the rest"); t.unfold(id); assert.deepEqual(see(), was, "and closed all is as before"); }
});
test("a short call stays where it is", () => { const { t, see } = make(); talk(t, 20); t.call({ id: "c", name: "Bash", detail: "one\ntwo\nthree", state: "ok" }); see(); t.unfold("c"); const v = see(); assert.equal(v.from + v.n, v.total); });
test("a call further up stays under the pointer, and opens downwards", () => {
  const { t, see } = make(); talk(t, 4); t.call({ id: "c", name: "Bash", detail: LONG, state: "ok" }); talk(t, 4); const was = see(), row = 8 - was.from; t.unfold("c"); const v = see(); assert.ok(8 - v.from >= 0 && 8 - v.from <= row, `${row} ${8 - v.from}`);
});
test("with a reply after the last call Ctrl+O keeps the reply in sight", () => { const { t, see } = make(); t.call({ id: "c", name: "Bash", detail: LONG, state: "ok" }); t.add("say", "The answer."); see(); t.unfold(); const v = see(); assert.equal(v.from + v.n, v.total); });
test("what opens never stays asked for in a block that shows only the last lines", () => { const { t, see } = make({ brief: 3 }); ask(t); see(); t.unfold(); see(); talk(t); assert.ok(see()); });
test("a theme that draws the marks and the tags by itself: asked before and after the letters, and the plain ones come back when it fails", () => {
  const MD = "# Title\n\n- one\n\n```js\nlet a\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |", error = console.error; const run = (more) => { const { t, see } = make(more); t.add("say", MD); t.call({ id: "c", name: "Read", detail: "a.js", state: "ok" }); return see(); };
  let before = 0, after = 0, tags = 0; const was = run({}); assert.deepEqual(run({ marks: { pen: (g, m, o) => { o.after ? after++ : before++; assert.ok(Number.isFinite(o.at + o.top + o.low + o.lh + o.px + o.e + o.left)); } }, panel: { tagged: (g, o) => { tags++; return o.x + 50; } } }), was); assert.ok(before > 6 && after === before && tags > 0, `${before} ${after} ${tags}`);
  let said = 0, tried = 0; console.error = () => said++; try { assert.deepEqual(run({ marks: { pen() { tried++; throw new Error("chalk"); } }, panel: { tagged() { tried++; throw new Error("tag"); } } }), was); } finally { console.error = error; } assert.equal(said, 2, "said once for each"); assert.equal(tried, 2, "and not tried again");
});
test("the lines of the chalk have the same form every time", async () => {
  const { frame, stroke, tick } = await import("../src/themes/town/chalk.js"), draw = (y) => { const at = [], g = { beginPath() {}, closePath() {}, fill() {}, moveTo: (a, b) => at.push([a, b - y]), lineTo: (a, b) => at.push([a, b - y]) }; stroke(g, 0, y, 300, y, 3, "#fff", "a"); frame(g, 5, y, 60, 20, 2, "#fff", "b"); tick(g, 9, y, 10, 2, "#fff"); return at.map((p) => p.map((v) => +v.toFixed(6))); };
  assert.deepEqual(draw(10), draw(400)); assert.ok(draw(0).every((p) => p.every(Number.isFinite)));
});
test("a cell of calls says that calls failed: a test run of its own may count failed tests beside it", () => {
  const said = [], real = document.createElement; document.createElement = () => { const c = real(), g = c.getContext(); c.getContext = () => new Proxy(g, { get: (o, k) => (k === "fillText" ? (t) => said.push(String(t)) : o[k]), set: (o, k, v) => { o[k] = v; return true; } }); return c; };
  try { for (const [n, words] of [[1, "1 call failed"], [2, "2 calls failed"]]) { const { t, see } = make(); said.length = 0; for (let i = 0; i < 3; i++) t.call({ id: `c${i}`, name: "Bash", detail: "npm test", state: i < n ? "bad" : "ok", note: i < n ? "2 failed" : "" }); see(); assert.ok(said.includes(words), said.join(" | ")); assert.ok(!said.includes(`${n} failed`)); } } finally { document.createElement = real; }
});
test("lines that are written after the sheet went to the chip, and before the first picture, are sent too", () => {
  const { t, see } = make(), { map } = t.mesh.material, chip = { version: 0, copies: 0, upload() { if (chip.version !== map.version) { chip.version = map.version; map.onUpdate?.(map); } }, copyTextureToTexture() { chip.copies++; } }; const picture = () => { t.mesh.onBeforeRender(chip, null, null); chip.upload(); };
  t.add("say", "First words."); see(); chip.upload(); const before = map.version; t.add("say", "Again."); see(); assert.equal(map.version, before, "only some lines are new"); picture(); assert.ok(chip.copies > 0, "the lines lay beside the sheet and were thrown away"); assert.equal(chip.version, map.version);
  const n = chip.copies; picture(); assert.equal(chip.copies, n, "nothing new, nothing sent");
});
test("a call inside a closed group, opened from elsewhere, opens with its group; the next press closes only the call", () => {
  const { t, see } = make(); t.call({ id: "a", name: "Edit", detail: "a.ts", state: "ok" }); t.call({ id: "b", name: "Bash", detail: "npm test", state: "bad", note: "3 failed", out: "one\ntwo\nthree\nfour" }); t.call({ id: "c", name: "Read", detail: "b.ts", state: "ok" }); const shut = see().total;
  assert.equal(t.unfold("b"), true); const open = see().total; assert.ok(open >= shut + 5, `${shut} ${open}`); assert.equal(t.unfold("b"), false); assert.ok(see().total < open); assert.equal(t.unfold("b"), true); assert.equal(see().total, open);
});
