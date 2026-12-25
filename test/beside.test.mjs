// A press beside Allow, Always or Deny answers nothing.   node --test test/beside.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
const pen = () => new Proxy({ font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText, LETTERS } = await import("../src/engine/text.js"), { createDrag } = await import("../src/engine/drag.js"), { gateSays } = await import("../src/engine/harness.js");
const LINE = 28.4, W = 1000, press = (choice) => ({ name: "answer", payload: { choice }, live: () => true });
/** What a press at every pixel of the height does, at x: runs of [choice or null, height]. */
const column = (rows, more, x = 34) => {
  const H = 40 + LINE * rows, t = createText({ size: [20, 20], page: [W, H], ...more }), foot = () => true; for (let i = 0; i < 30; i++) t.add("say", `Words ${i}.`); t.add("ask", "Allow Bash?", "gate", { foot }); t.call({ id: "g", name: "Bash", detail: "npm publish", state: "ask", foot });
  for (const [c, text] of [["allow", "Allow (Y)"], ["always", "Always allow (A)"], ["deny", "Deny (N)"]]) t.add("option", text, "answers", { foot, clear: c !== "allow", press: press(c) }); t.typed = 1e9; for (let i = 0; i < 8; i++) t.update(0.01, 0, "", 1);
  const at = (px, y) => { const r = t.pick({ intersectObject: () => [{ uv: { x: px / W, y: y / H } }] }); return r?.name === "answer" ? r.payload.choice : null; }, runs = []; for (let y = 0; y < H; y++) { const c = at(x, y); if (runs.at(-1)?.[0] === c) runs.at(-1)[1]++; else runs.push([c, 1, y]); } return { runs, at };
};
for (const [name, more] of [["plain words", {}], ["handwriting", { words: { face: "x", weight: 600, scale: 1.2 } }], ["a board of even lines", { flaps: 2 }], ["rows of different height", { heights: { blank: 0.45, call: 1.6, you: 1.3, ask: 1.2 } }]]) for (const rows of [22, 9, 7]) test(`${name}, ${rows} rows: between two answers is a strip that does nothing`, () => {
  const { runs, at } = column(rows, more), said = runs.filter(([c]) => c).map(([c]) => c); assert.deepEqual(said, ["allow", "always", "deny"]); const from = runs.findIndex(([c]) => c === "allow"); for (const i of [from + 1, from + 3]) { assert.equal(runs[i][0], null); assert.ok(runs[i][1] >= runs[from][1] * 0.25, `${runs[i][1]} of ${runs[from][1]}`); }
  if (!more.flaps) for (const i of [from + 1, from + 3]) assert.ok(runs[i][1] > runs[from][1], "and here a whole row, also where the room is small"); const y = runs[from][2] + 5; assert.equal(at(34, y), "allow"); assert.equal(at(26, y), null, "left of it"); assert.equal(at(30 + 10 * 24 + 12, y), null, "right of it");
});
test("the strip is at least a quarter of a line, however large the handwriting", () => { for (const s of [0.9, 1, 1.05, 1.2, 1.5]) { const [up, down] = LETTERS(s); assert.ok(1.42 - up - down >= 1.42 / 4 - 1e-9, `${s}`); } });
test("pressed on one answer and let go on another, or beside it: nothing", () => {
  const on = {}, taps = [], view = { under: null }; createDrag({ root: { addEventListener: (n, f) => (on[n] = f), removeEventListener() {} }, pick: () => view.under, act() {}, tap: (e, x) => taps.push(x) }); const e = { button: 0, pointerId: 1, pointerType: "mouse", clientX: 5, clientY: 5, detail: 1 }, A = press("allow"), D = press("deny");
  for (const [down, up, what] of [[A, A, A], [D, A, null], [A, D, null], [A, null, null], [null, A, null]]) { view.under = down; on.pointerdown(e); view.under = up; on.pointerup(e); on.click(e); assert.equal(taps.pop(), what); }
});
test("the question says who asks, when that is not the conversation in sight", () => { assert.equal(gateSays({ tool: "Bash" }).title, "Allow Bash?"); assert.equal(gateSays({ tool: "Bash" }, false, "Explore 2").title, "Explore 2 asks: Allow Bash?"); });
test("the cards in Season answer on the card, not in the corners beside it", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/themes/season/hud.js", import.meta.url), "utf8"), take = (n) => src.match(new RegExp(`export const ${n} = (.+);`))[1], CARD = new Function(`return ${take("CARD")}`)(), within = new Function(`return ${take("within")}`)();
  for (const n of ["deny", "allow"]) { assert.ok(within(CARD[n], 0.5, 0.5)); assert.ok(within(CARD[n], 0.5, 0.95)); } assert.ok(!within(CARD.allow, 0.03, 0.05)); assert.ok(!within(CARD.allow, 0.97, 0.97)); assert.ok(!within(CARD.deny, 0.97, 0.05)); assert.ok(!within(CARD.deny, 0.03, 0.97));
});
