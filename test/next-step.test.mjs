// What a prompt says must be true: a message waits for "the next step" only while the agent itself works. A command in the background or a subagent alone does not keep it waiting.
// And a label on a small plate is read whole: the tail of a letter does not hang over the edge.
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { test } from "node:test"; import { write } from "../src/themes/kitchen-top/letters.js";
const of = (name) => readFileSync(new URL(`../src/themes/${name}/index.js`, import.meta.url), "utf8");
for (const name of ["encore", "kitchen-top", "pixel", "town"]) test(`${name}: "read at the next step" only while the agent works`, () => {
  const all = [...of(name).matchAll(/([\w.| ]+) \? (?=[`"][^`"]*next step)/g)].map((m) => m[1].trim()); assert.ok(all.length, "the words are there"); for (const when of all) assert.match(when, /^s\.working( \|\| s\.resting)?$/, when);
});
test("The Kitchen: the tail of Deny stays on its plate in a small window", () => {
  const at = { y: 0, q: 1 }, past = [], seen = [], g = new Proxy({ save: () => past.push({ ...at }), restore: () => Object.assign(at, past.pop()), translate: (x, y) => { at.y += y * at.q; }, scale: (x, q) => { at.q *= q; }, fillText: (t, x, y) => seen.push({ base: at.y + y * at.q, q: at.q }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
  for (const [k, b, least] of [[900 / 3456, 20, 0.78], [1440 / 3456, 20, 0.9]]) { const z = Math.max(24, 10.8 / k) * 1.15; seen.length = 0; write("enamel", g, "Deny", { a: 53, b, z, color: "#a00", k, nails: false }); const { base, q } = seen[0]; assert.ok(q >= least, `pressed to ${q}`); assert.ok(base + z * 0.22 * q <= b, `tail ends at ${base + z * 0.22 * q} of ${b}`); assert.ok(base - z * 0.65 * q >= -b, "the capital keeps its head"); }
  seen.length = 0; write("enamel", g, "Allow", { a: 53, b: 20, z: 47.7, color: "#a00", k: 0.26, nails: false }); assert.equal(seen[0].q, 1);
});
// When only some lines are new, only those are sent and the version of the picture stays the same. These two worlds print their words onto the paper or the glass only when something changed, so they have to look at `drawn` as well, or new words stand there late.
for (const file of ["kitchen-top/stage.js", "encore/tube.js"]) test(`${file}: a single new line is printed at once`, () => { const text = readFileSync(new URL(`../src/themes/${file}`, import.meta.url), "utf8"); assert.match(text, /material\.map\?\.version/); assert.match(text, /userData\.drawn/); });
