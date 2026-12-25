// A theme may hang something of its own on a text sheet, but not under a name that the sheet has already.   node --test test/sheet-names.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { readFileSync, readdirSync } from "node:fs";
const pen = () => new Proxy({ font: "10px x", measureText: (t) => ({ width: String(t).length * 6 }) }, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js"), names = new Set(Object.keys(createText({ size: [20, 20], page: [900, 420] })));
const src = new URL("../src/themes/", import.meta.url), reads = ["plain", "keep", "restore", "clear", "bring", "pick", "typed", "marked", "dispose"].filter((k) => names.has(k)); // what the harness asks every sheet for. A theme may bend the glass (at), but these must stay what they are
test("no theme covers up what the harness asks a text sheet for", () => {
  assert.ok(names.has("plain") && names.has("mark")); const bad = [];
  for (const f of readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".js"))) { const text = readFileSync(new URL(f, src), "utf8"); if (!text.includes("createText(")) continue; for (const [, k] of text.matchAll(/\bt\.(\w+) = (?!=)/g)) if (reads.includes(k)) bad.push(`${f}: ${k}`); }
  assert.deepEqual(bad, []);
});
