// Text size, normal or small: the same in all ten themes.   node --test test/size.test.mjs
import assert from "node:assert/strict"; import { readFile } from "node:fs/promises"; import test from "node:test";
let ink = []; const pen = () => { const o = { font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; }, fillText(t, x, y) { ink.push([y, String(t)]); } }; return new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } }); };
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createSize, FINE, smaller } = await import("../src/engine/size.js"), { createText } = await import("../src/engine/text.js"), foot = () => true, PX = 20;
const see = (t, small = 1) => { t.typed = 1e9; for (let i = 0; i < 3; i++) { ink = []; t.redraw(); t.update(0.01, 0, "", 1, small); } const lines = new Map(); for (const [y, s] of ink) lines.set(Math.round(y), `${lines.get(Math.round(y)) ?? ""}${s} `); return [...lines].sort((a, b) => a[0] - b[0]).map(([, s]) => s.trim()).filter(Boolean); };
const store = (t = new Map()) => { Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => t.get(k) ?? null, setItem: (k, v) => t.set(k, v) } }); return t; };

test("two words, normal and small, and the browser remembers them", () => {
  const kept = store(); let told = 0; const size = createSize("x: text", () => { told++; }); assert.equal(size.now, "normal"); assert.equal(size.of(20, 0.7), 1);
  size.toggle(); assert.equal(size.now, "small"); assert.equal(kept.get("x: text"), "small"); assert.equal(size.of(20, 0.7), 0.7); assert.ok(createSize("x: text").small); size.toggle(); assert.equal(kept.get("x: text"), "normal"); assert.equal(told, 2);
});
test("what stands there from another version, or no store at all, means normal", () => {
  store(new Map([["x: text", "tall"]])); assert.equal(createSize("x: text").now, "normal");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("private"); } }); const size = createSize("x: text"); assert.equal(size.now, "normal"); size.toggle(); assert.equal(size.now, "small"); store();
});
test("small letters are never finer than can be read, and never larger than the normal ones", () => {
  for (let px = 8; px < 40; px += 0.5) { const k = smaller(px, 0.72); assert.ok(k <= 1 && k >= 0.72); assert.ok(px * k >= Math.min(px, FINE) - 1e-9, `${px}`); }
});
test("a request that needs the room is written no smaller than at the normal size", () => {
  const ask = () => { const t = createText({ size: [PX, PX], page: [900, Math.ceil(40 + 11 * PX * 1.42)] }); t.add("ask", "Allow Write?", "gate", { foot }); t.call({ id: "g", state: "ask", foot, name: "Write", detail: "src/a.sh", lines: Array.from({ length: 80 }, (_, i) => `+ line ${i}`) }); for (const a of ["Allow (Y)", "Deny (N)"]) t.add("option", a, "answers", { foot, press: { name: "answer" } }); return t; };
  const a = ask(), b = ask(), one = see(a), two = see(b, 0.74); assert.ok(b.row >= PX * 0.7 - 0.01 && b.row <= a.row + 0.01, `${a.row} ${b.row}`); for (const said of [one, two]) for (const w of ["src/a.sh", "Allow (Y)", "Deny (N)"]) assert.ok(said.some((l) => l.includes(w)), said.join("\n"));
});
test("who has scrolled back keeps the same line at the top; who has not, the end", () => {
  const t = createText({ size: [PX, PX], page: [900, 600], fade: [1, 1] }); for (let i = 0; i < 40; i++) t.add("say", `Part ${i}. ${"word ".repeat(40)}`); see(t); t.scroll(60); const top = see(t).find((l) => /^Part \d+/.test(l)), at = () => t.places[0][0], was = at(); t.hold(); const now = see(t, 0.74); assert.equal(at(), was); assert.ok(now.some((l) => l.startsWith(top.slice(0, 8))), `${top}\n${now.join("\n")}`); assert.ok(t.scrolled > 1);
  t.hold(); see(t, 1); assert.equal(at(), was); t.scroll(-1e9); see(t); t.hold(); const end = see(t, 0.74); assert.equal(t.scrolled, 0); assert.ok(end.join("\n").includes("Part 39."));
});
test("all ten themes offer it with the same words, the same command, the same key and in their menu", async () => {
  for (const n of ["abyss", "blocks", "cockpit", "encore", "kitchen-top", "pixel", "season", "tower", "town", "tree"]) { const code = await readFile(new URL(`../src/themes/${n}/index.js`, import.meta.url), "utf8");
    assert.ok(code.includes('{ what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" }'), n); assert.match(code, /local: \{[^\n]*"\/text": (size\.toggle|toggleText)/, n); assert.match(code, /, text: (size\.toggle|toggleText) \}/, n); assert.match(code, /"[\w-]+: text"/, n);
  }
});
