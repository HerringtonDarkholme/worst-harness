// A plan and a question keep all their answers in sight: what does not fit is above them, under their title, and is counted.   node --test test/plan-room.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
let ink = []; const pen = () => { const o = { font: "10px x", measureText(t) { return { width: String(t).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.6 }; }, fillText(t, x, y) { ink.push([y, String(t), this.globalAlpha]); } }; return new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => {}), set: (q, k, v) => { q[k] = v; return true; } }); };
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, getContext: () => (c.pen ??= pen()) }; return c; } };
const { createText } = await import("../src/engine/text.js"), foot = () => true, PX = 20;
const see = (t) => { t.typed = 1e9; for (let i = 0; i < 3; i++) { ink = []; t.redraw(); t.update(0.01, 0, "", 1); } const lines = new Map(); for (const [y, s] of ink) lines.set(Math.round(y), `${lines.get(Math.round(y)) ?? ""}${s} `); return [...lines].sort((a, b) => a[0] - b[0]).map(([, s]) => s.trim()).filter(Boolean); };
const glass = (rows, look) => { const t = createText({ size: [PX, PX], page: [900, Math.ceil(40 + rows * PX * 1.42)], ...look }); for (let i = 0; i < 20; i++) t.add("say", `Words ${i}.`); return t; };
const PLAN = ["Approve the plan (Y)", "Keep planning (N)"], LOOKS = { plain: {}, "other heights": { heights: { blank: 0.45, call: 1.6, you: 1.3, ask: 1.2 } }, "a board with flaps": { flaps: 4 } };
const plan = (rows, n, look) => { const t = glass(rows, look); t.add("ask", "Plan, ready for your approval:"); t.stream("plan", Array.from({ length: n }, (_, i) => `${i + 1}. Step ${i + 1}`).join("\n")); for (const a of PLAN) t.add("option", a, "answers", { foot, clear: a !== PLAN[0], press: { name: "answer" } }); t.bring("question"); return t; };
const ask = (rows, n, look, multi) => { const t = glass(rows, look); t.add("ask", "Which of these shall it be?"); for (let i = 1; i <= n; i++) t.add("option", `${i}. Choice number ${i}`, undefined, { foot, press: { name: "pick", payload: { index: i - 1 } } }); t.add("dim", "Press or click the one you want.", "words pick"); if (multi) t.add("dim", "Send: nothing chosen yet", "chosen", { foot }); t.bring("question"); return t; };
for (const [name, look] of Object.entries(LOOKS)) {
  test(`a plan of any length, ${name}: its title and every answer in one view`, () => {
    for (const rows of [10, 13, 16, 24, 40]) for (let n = 1; n <= 45; n++) { const all = see(plan(rows, n, look)), said = all.join("\n"), where = `${rows} rows, ${n} steps:\n${said}`; assert.ok(all.some((l) => l.startsWith("Plan, ready")) && PLAN.every((a) => said.includes(a)), where); if (!/\b1\. Step 1\b|Step 1$/m.test(said)) assert.match(said, /(Plan|Question|Choices) starts? \d+ lines? up/, where); }
  });
  test(`a question, ${name}: its title and its last line in sight, and what is not is counted and can be reached`, () => {
    for (const multi of [false, true]) for (const rows of [8, 10, 13, 16, 24]) for (const n of [2, 4, 9, 14]) { const t = ask(rows, n, look, multi), all = see(t), said = all.join("\n"), where = `${rows} rows, ${n} choices${multi ? ", several" : ""}:\n${said}`; assert.ok(all.some((l) => l.startsWith("Which of these")), where); assert.ok(said.includes(multi ? "Send:" : `Choice number ${n}`), where);
      const got = new Set(all.filter((l) => /Choice number/.test(l))); if (got.size < n) assert.match(said, /(Plan|Question|Choices) starts? \d+ lines? up/, where); for (let i = 0; i < 40; i++) { t.scroll(1); for (const l of see(t)) if (/Choice number/.test(l)) got.add(l); } assert.equal(got.size, n, `${where}\nreached: ${[...got].join(", ")}`); }
  });
}

test("a question whose choices are drawn elsewhere still begins at its start", () => { const t = glass(8, {}); t.add("ask", Array.from({ length: 30 }, (_, i) => `Line ${i}`).join("\n")); t.only = "question"; t.bring("question"); const all = see(t); assert.equal(all[0], "Line 0", all.join("\n")); assert.ok(!all.some((l) => l === "Line 29")); });
test("a long reply that is brought to its start begins with its first line, also when \"Newer text\" takes a row", () => { for (let rows = 6; rows < 20; rows++) { const t = glass(rows, {}); t.add("you", "Tell me more"); t.add("say", Array.from({ length: 40 }, (_, i) => `Line ${i}`).join("\n")); t.bring("reply"); const all = see(t); assert.ok(all.includes("Newer text"), all.join("\n")); assert.equal(all[0], "Line 0", `${rows} rows:\n${all.join("\n")}`); } });
test("some lines of a long plan stand beside its title and its answers, also in a small window", () => {
  for (const look of [LOOKS.plain, LOOKS["other heights"]]) for (const rows of [8, 9, 10, 11, 12, 13, 16]) for (const n of [12, 40]) { const all = see(plan(rows, n, look)), said = all.join("\n"), some = all.filter((l) => /Step/.test(l)).length; assert.ok(some >= (rows < 10 ? 2 : 4), `${rows} rows, ${n} steps: ${some}\n${said}`); assert.ok(all.some((l) => l.startsWith("Plan, ready")) && PLAN.every((a) => said.includes(a)), said); }
});
test("the title of a question in the first row is as clear as the rest", () => {
  let some = 0; for (let rows = 6; rows < 20; rows++) { const t = ask(rows, 4, {}, false), all = see(t); if (!all[0].startsWith("Which of these") || / up$/.test(all[1])) continue; some++; assert.ok(ink.every(([, , a]) => a === undefined || a === 1), `${rows} rows: ${JSON.stringify(ink.slice(0, 3))}`); } assert.ok(some);
});
