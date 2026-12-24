// Only the lines that changed are drawn again and sent to the chip, and then the version of the map stays as it is. A theme that keeps a picture of its words (Encore) sees such a change by mesh.userData.drawn alone.   node --test test/glass.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
let wiped = 0; const pen = () => new Proxy({ font: "10px x", clearRect() { wiped++; }, measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js");
test("every change of lines raises userData.drawn, also when the version of the map stays", () => {
  const t = createText({ size: [20, 20], page: [1000, 40 + 28.4 * 22] }), map = t.mesh.material.map, words = "Words that come in one after the other while somebody reads.", see = () => { t.typed = 1e9; t.update(1 / 60, 0, ""); return [wiped, map.version, t.mesh.userData.drawn ?? 0]; }; for (let i = 0; i < 8; i++) t.add("say", `Words ${i}.`); t.stream("z", "W", true); see(); see();
  let quiet = 0, was = see(); for (let i = 2; i <= words.length; i++) { t.stream("z", words.slice(0, i), true); const now = see(); if (now[0] === was[0]) continue; assert.ok(now[2] > was[2], `drawn at letter ${i}, and told`); if (now[1] === was[1]) quiet++; was = now; } // a word appears when it is whole
  assert.ok(quiet >= 6, `most words come without a new version, that is the case this is for: ${quiet}`); const now = see(); assert.equal(now[2], was[2], "nothing new, nothing told");
});
