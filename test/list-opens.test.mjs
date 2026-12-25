// The list of subagents (/subagents) opens the conversation of one: Enter or a click. The keys ask the theme for that (`visit` in createHarness); without it the list can only stop one.
// The arrow keys first show the answers with none of them marked (-1). A theme that lights its own answers must not light one then, and must take the list, so that the answers do not stand there twice.
import assert from "node:assert/strict"; import { existsSync, readdirSync, readFileSync } from "node:fs"; import { test } from "node:test";
const dir = new URL("../src/themes/", import.meta.url), LATER = new Set(); // these open one by a click in the scene only, so far
for (const name of readdirSync(dir)) {
  const file = new URL(`${name}/index.js`, dir); if (!existsSync(file)) continue; const text = readFileSync(file, "utf8"); if (!text.includes("createVisit(")) continue;
  test(`${name}: the list of subagents opens a conversation`, { todo: LATER.has(name) }, () => assert.match(text, /visit: \{ get id\(\) \{ return \w+\.id; \}, go\b/));
}
const themes = readdirSync(dir).map((name) => [name, new URL(`${name}/index.js`, dir)]).filter(([, f]) => existsSync(f)).map(([name, f]) => [name, readFileSync(f, "utf8")]).filter(([, text]) => /glass\.menus = \(items, i\)/.test(text));
for (const [name, text] of themes) test(`${name}: the answers come with none marked`, () => {
  const body = /glass\.menus = (\(items, i\) => \{\n[\s\S]*?\n  \};)/.exec(text)[1], s = {}, run = (state, items, i) => { const f = new Function("game", "options", "lay", "yesNo", `let keyed = "old"; const markRow = ${body} return (items, i) => [markRow(items, i), keyed];`)({ state }, { high: 9 }, { cards: 9 }, (q) => (q.gate ? "gate" : null)); return f(items, i); }; void s;
  for (const [state, items] of [[{ gate: {} }, ["1. Yes", "2. Yes, always", "3. No"]], [{ ask: { options: ["one", "two"] } }, ["1. one", "2. two"]]]) { assert.deepEqual(run(state, items, -1), [true, null]); assert.equal(run(state, items, 1)[0], true); assert.ok(run(state, items, 1)[1]); }
});
// The pull request can be opened from every world: a click on its number, or a row of the menu.
for (const [name, text] of themes.filter(([n]) => !LATER.has(n))) test(`${name}: the pull request can be opened`, () => { const words = [text, ...["board.js", "controls.js", "hud.js"].map((f) => new URL(`${name}/${f}`, dir)).filter((f) => existsSync(f)).map((f) => readFileSync(f, "utf8"))].join("\n"); assert.match(words, /\bpr\??\.url\b/); assert.match(words, /"follow"/); });
