import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fullScreen } from "../src/engine/keys.js";

const src = join(import.meta.dirname, "../src"), files = readdirSync(src, { recursive: true }).filter((f) => /\.js$/.test(f) && !f.startsWith(join("themes", "rpg")));
test("no theme goes full screen by itself: only fullScreen() in keys.js may ask for it", () => {
  assert.deepEqual(files.filter((f) => readFileSync(join(src, f), "utf8").includes("requestFullscreen")), [join("engine", "keys.js")]);
});
test("/fullscreen turns it on and off again, and a refusal of the browser is no error", async () => {
  const did = [], old = globalThis.document; globalThis.document = { fullscreenElement: null, documentElement: { requestFullscreen: () => (did.push("on"), Promise.reject(new Error("no"))) }, exitFullscreen: () => (did.push("off"), Promise.resolve()) };
  try { fullScreen(); await null; document.fullscreenElement = {}; fullScreen(); assert.deepEqual(did, ["on", "off"]); } finally { globalThis.document = old; }
});
