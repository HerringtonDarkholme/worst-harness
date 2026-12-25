// Marked words stay readable: their ground is far enough from every ink of every theme.   node --test test/mark-ground.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { readFileSync, readdirSync } from "node:fs";
import { groundOf } from "../src/engine/text.js";
const src = new URL("../src/", import.meta.url), files = readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".js"));
const lum = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const base = {}, found = []; // names such as DIM are looked up in the same file; what a theme leaves out comes from the engine
for (const f of files.sort((a, b) => (b === "engine/text.js") - (a === "engine/text.js"))) { const text = readFileSync(new URL(f, src), "utf8"), named = Object.fromEntries([...text.matchAll(/\b([A-Z]\w*) = "(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]));
  for (const [, body] of text.matchAll(/\{([^{}]*\byou: ?(?:"#[0-9a-f]{6}"|[A-Z]\w*)[^{}]*)\}/g)) { const ink = {}, open = [];
    for (const [, k, hex, name] of body.matchAll(/\b(\w+): ?(?:"(#[0-9a-f]{6})"|([A-Z]\w*))/g)) { const c = hex ?? named[name]; if (c) ink[k] = c; else open.push(k); }
    if (f === "engine/text.js") Object.assign(base, ink); else if (ink.you) found.push([f, ink, open]); } }
test("every theme's palette is found", () => assert.ok(base.say && found.length >= 8, `${found.length}`));
for (const [f, own, open] of found) test(`marked words can be read: ${f}`, () => {
  const ink = { ...base, ...own }, ground = groundOf(ink.you, ink.say), low = []; for (const k of open) delete ink[k]; for (const k of ["you", "say", "tool", "dim", "ask", "option", "code", "warn", "ok", "bad"]) if (ink[k]) { const c = contrast(ink[k], groundOf(ink.you, ink[k])); /* each line has the ground for its own letters */ if (c < 4.5) low.push(`${k} ${ink[k]} ${c.toFixed(2)}`); }
  if (process.env.SHOW) console.log(f, ground, "say", contrast(ink.say, ground).toFixed(1), "you", contrast(ink.you, ground).toFixed(1), low.join(", "), open.length ? `not checked: ${open}` : "");
  assert.deepEqual(low, []);
});
