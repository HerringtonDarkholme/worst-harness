// The sign at the end of a tool call, and the word before it, never stand on the letters, also when the writing is small.   node --test test/sign-room.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
let ink = []; const pen = () => { const o = { font: "10px x", textAlign: "left", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; }, fillText(t, x, y) { const w = this.measureText(t).width; ink.push({ t: String(t), y, from: this.textAlign === "right" ? x - w : x, to: this.textAlign === "right" ? x : x + w }); }, arc(x, y, r) { ink.push({ sign: true, y, from: x - r, to: x + r }); } }; return new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } }); };
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js"), wall = "abcdefghi/".repeat(40);
for (const zoom of [0.6, 0.8, 1, 1.4, 2.4]) for (const [name, call] of [["a request", { state: "ask" }], ["a finished call with a note", { state: "ok", note: "2,113 lines read" }], ["a failed one", { state: "bad" }]])
  test(`${name}, letters of ${Math.round(20 * zoom)} px`, () => {
    const t = createText({ size: [20, 20], page: [1000, 700] }); t.call({ id: "g", name: "Bash", detail: wall, ...call }); t.typed = 1e9; for (let i = 0; i < 3; i++) { ink = []; t.redraw(); t.update(0.01, 0, "", zoom); }
    const code = ink.filter((q) => q.t?.includes("abc")), right = Math.max(...code.map((q) => q.to)), row = code[0].y, end = ink.filter((q) => !code.includes(q) && q.from > 500 && Math.abs(q.y - row) < 20 * zoom * 0.6); assert.ok(code.length); if (call.state === "ask") assert.ok(ink.some((q) => q.sign)); for (const q of end) assert.ok(q.from >= right - 0.01, `${q.t ?? "sign"} begins at ${q.from.toFixed(0)}, the letters end at ${right.toFixed(0)}`);
  });
