// Text that has only so much room on a canvas: src/engine/fit.js.   node test/fit.test.mjs
import assert from "node:assert/strict"; import { fitted, longest } from "../src/engine/fit.js"; import { columns } from "../src/engine/script.js";
let asked = 0; const g = { measureText(t) { asked += t.length; return { width: columns(t) * 10 }; } };
for (const [text, w, want] of [["short", 100, "short"], ["exactly ten", 110, "exactly ten"], ["one two three", 80, "one two…"], ["one two three", 90, "one two…"], ["", 50, ""], [undefined, 50, ""], [42, 50, "42"], ["abc", 5, "a…"], ["日本語の長い文章です", 90, "日本語の…"], ["👨‍👩‍👧‍👦👨‍👩‍👧‍👦👨‍👩‍👧‍👦", 50, "👨‍👩‍👧‍👦👨‍👩‍👧‍👦…"]]) assert.equal(fitted(g, text, w), want);
asked = 0; const long = fitted(g, "/work/a".repeat(20_000), 400); assert.equal(columns(long), 40); assert.ok(asked < 10_000, `${asked} letters measured`); for (let n = 1; n < 40; n++) assert.equal(longest(39, (k) => k <= n), Math.min(n, 39)); console.log("fit: passed");
