// The list "Subagents": its rows, its order, and its keys.   node --test test/agents.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
globalThis.document ??= { addEventListener() {}, removeEventListener() {} }; globalThis.document.createElement ??= () => ({}); globalThis.dispatchEvent ??= () => {}; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {};
const { createHarness } = await import("../src/engine/harness.js"), { createGame } = await import("../src/core.js"), A = await import("../src/engine/agents.js");
const start = (id, name, task, more) => ({ type: "minion.start", id, name, task, ...more }), end = (id, ok = true, result = "Done.") => ({ type: "minion.end", id, ok, result });
const rig = ({ visit = true } = {}) => {
  const game = createGame(), acts = [], went = [], input = { value: "", selectionStart: 0, selectionEnd: 0, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }, focus() {} };
  const glass = { now: { items: [] }, wide: 90, high: 60, prompt: "", hint: "", add() {}, drop() {}, write(t) { glass.prompt = t; }, menu(items, at, note) { glass.now = { items, at, note }; }, note(t) { glass.hint = t; }, scroll() {}, unfold: () => false, clear() {}, quiet() {}, settle: () => true, call() {}, stream() {} };
  const h = createHarness({ game, input, glass, live: { append() {}, replaceChildren() {}, childElementCount: 0 }, sound: { event() {} }, words: { gate: "", start: () => "" }, view: { focus() {}, hold() {}, release() {} }, ...(visit && { visit: { id: null, go(id) { this.id = id; went.push(id); } } }) }); game.act = (n, p) => acts.push([n, p]);
  game.send({ type: "connection", state: "live" }); game.send({ type: "loadout", model: "Opus", modelId: "claude-opus-5-6" });
  const key = (k, more = {}) => h.key({ key: k, code: /^[a-z]$/i.test(k) ? `Key${k.toUpperCase()}` : "", shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...more }), type = (t) => { for (const c of t) if (!key(c)) { input.value += c; input.selectionStart = input.selectionEnd = input.value.length; h.typed(); } };
  return { h, game, acts, went, input, glass, key, type, open: () => key("a", { altKey: true }), items: () => glass.now.items, send: (...l) => { for (const e of l) game.send(e); h.update(0.02); } };
};

test("what a row says", () => {
  const g = createGame(); for (const e of [{ type: "loadout", model: "Opus", modelId: "claude-opus-5-6" }, start("a", "Explore", "Find the\n timer"), start("b", "Explore", "Trace it", { model: "claude-haiku-4-5" }), start("c", "Plan", "Plan it"), { type: "minion.update", id: "b", doing: "reading src/retry.ts", tokens: 12400 }, end("a"), end("c", false, "It broke")]) g.send(e);
  const t = Date.now() + 130e3, rows = A.agentRows(g.state, { now: t }); assert.deepEqual(rows.map((r) => [r.what, r.mark, r.doing, r.how]), [["Explore 2", "", "reading src/retry.ts", "Trace it"], ["Plan", "failed", "", "Plan it"], ["Explore", "done", "", "Find the timer"]]);
  assert.equal(rows[0].side, "2 min, 12k tokens, Haiku 4.5"); assert.equal(rows[1].side, "0 s"); assert.deepEqual(rows.map((r) => r.stop), [true, false, false]); assert.equal(A.countOf(g.state).text, "1 working, 1 done, 1 failed");
});
test("a story that is only retold has no time", () => { const g = createGame(); g.send({ ...start("a", "Explore", "x"), replay: true }); assert.equal(A.agentRows(g.state)[0].side, ""); g.send({ ...end("a"), replay: true }); assert.equal(A.agentRows(g.state)[0].side, ""); });
test("who asks for permission stands first and says so", () => { const g = createGame(); for (const e of [start("a", "Explore", "x"), start("b", "Plan", "y"), { type: "gate.ask", id: "g", tool: "Bash", detail: "rm", by: "b" }]) g.send(e); const r = A.agentRows(g.state); assert.equal(r[0].what, "Plan"); assert.match(r[0].doing, /permission/); assert.equal(A.countOf(g.state).text, "2 working"); });
test("order kept while a pointer is on it: new ones come at the end", () => { const rows = ["n", "b", "a"].map((key) => ({ key })); assert.deepEqual(A.inPlace(rows, ["a", "b"]).map((r) => r.key), ["a", "b", "n"]); });

test("Option+A and /subagents open it, Enter leads to the conversation, and it lives", () => {
  const r = rig(); r.send(start("a", "Explore", "Find it"), start("b", "Plan", "Plan it")); r.open(); assert.equal(r.items().length, 2); assert.match(r.items()[0], /^Explore/); r.send({ type: "minion.update", id: "a", doing: "reading x.ts" }); assert.match(r.items()[0], /reading x\.ts/);
  r.key("ArrowDown"); r.send(end("a")); assert.match(r.items()[r.glass.now.at], /^Plan/, "the chosen one stays chosen"); r.key("Enter"); assert.deepEqual(r.went, ["b"]); assert.equal(r.items().length, 0);
  r.open(); assert.match(r.items()[0], /^Back to the main conversation/); r.open(); assert.equal(r.items().length, 0, "the same key closes it"); r.type("/subagents"); r.key("Escape"); r.key("Enter"); assert.equal(r.items().length, 3); r.type("expl"); assert.equal(r.items().length, 1); r.key("Escape"); assert.equal(r.input.value, ""); assert.deepEqual(r.acts, []);
});
test("a theme can see which one is marked, and only while the list is open", () => { const r = rig(); assert.equal(r.h.marked, null); r.send(start("a", "Explore", "Find it"), start("b", "Plan", "Plan it")); assert.equal(r.h.marked, null); r.open(); assert.equal(r.h.marked, "a"); r.key("ArrowDown"); assert.equal(r.h.marked, "b"); r.key("Escape"); assert.equal(r.h.marked, null); r.key("?"); assert.equal(r.h.marked, null, "another list"); });
test("Stop is asked twice, and stops only that one", () => {
  const r = rig(); r.send(start("a", "Explore", "x"), start("b", "Explore", "y")); r.open(); r.key("ArrowDown"); r.key("Delete"); assert.deepEqual(r.acts, []); assert.match(r.glass.hint, /again to stop Explore 2/); r.key("Delete"); assert.deepEqual(r.acts, [["stopAgent", { id: "b" }]]);
  r.key("Delete"); r.h.update(3.2); r.key("Delete"); assert.equal(r.acts.length, 1, "too late is a first press again"); r.key("ArrowUp"); r.key("Delete"); assert.equal(r.acts.length, 1, "another row starts anew"); r.send(end("a", false, "Stopped"), end("b", false, "Stopped")); r.key("Delete"); r.key("Delete"); assert.equal(r.acts.length, 1, "nothing to stop");
});
test("a permission waits: opening, moving and closing answers nothing", () => {
  const r = rig(); r.send(start("a", "Explore", "x"), { type: "gate.ask", id: "g", tool: "Bash", detail: "rm" }); r.open(); assert.equal(r.items().length, 1); r.type("y"); r.key("Backspace"); r.input.value = ""; r.h.typed(); r.key("ArrowDown"); r.key("Escape"); assert.deepEqual(r.acts, []); r.open(); r.key("Enter"); assert.deepEqual(r.went, ["a"]); assert.deepEqual(r.acts, []);
  r.open(); r.send({ type: "gate.ask", id: "h", tool: "Bash", detail: "rm" }); assert.equal(r.items().length, 0, "a new request closes it"); assert.deepEqual(r.acts, []); });
test("nobody there, and a theme that cannot show a conversation", () => { const r = rig({ visit: false }); r.open(); assert.equal(r.items().length, 0); r.key("Enter"); r.key("Delete"); r.key("Escape"); r.send(start("a", "Explore", "x")); r.open(); assert.equal(r.items().length, 1); r.key("Enter"); assert.equal(r.items().length, 1); assert.deepEqual(r.acts, []); });
