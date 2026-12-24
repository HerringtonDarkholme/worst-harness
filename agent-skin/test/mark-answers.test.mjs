// What is marked over the answers of a request is handed over as it is written there.   node --test test/mark-answers.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
const pen = () => new Proxy({ font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; } }, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js");
test("marking words and answers together gives both, and an answer alone gives its words", () => {
  const [W, H] = [900, 420], t = createText({ size: [20, 20], page: [W, H] }), live = () => true; t.frame = () => ({ at: [0, 0, W, H] });
  t.add("say", "The last two need a column."); for (const [choice, text] of [["allow", "Allow (Y)"], ["deny", "Deny (N)"]]) t.add("option", text, "answers", { foot: live, press: { name: "answer", payload: { choice }, live } });
  t.typed = 1e9; for (let i = 0; i < 14; i++) { t.redraw(); t.update(0.01, 0, "", 1); }
  const box = { left: 0, top: 0 }, first = t.at(0, 0, box), last = t.at(W, H, box); assert.ok(first && last && first.of !== last.of);
  t.mark(first, last); assert.equal(t.marked, "The last two need a column.\n\nAllow (Y)\n\nDeny (N)");
  t.mark({ of: last.of, n: 0 }, last); assert.equal(t.marked, "Deny (N)"); t.mark(null); assert.equal(t.marked, "");
});
