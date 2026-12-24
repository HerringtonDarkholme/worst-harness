// The film of a session: what it shows is counted, nothing private is in it, and what is not understood is said.   node --test test/film.test.mjs
import assert from "node:assert/strict"; import { spawn } from "node:child_process"; import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test";
import { createGame } from "../src/core.js"; import { FilmError, filmOf, findSession, isTest } from "../server/film.js"; import { alone } from "./pretend.mjs"; import { writeSession } from "./invented-session.mjs";
const box = (t) => { const dir = mkdtempSync(join(tmpdir(), "film-")); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; }, of = (film, type) => film.events.filter(([, e]) => e.type === type).map(([, e]) => e);
test("20 to 30 seconds, in order, with counted numbers", async (t) => {
  for (const kind of ["goal", "plain", "broken-end"]) {
    const path = writeSession(box(t), kind), { events, length, counts } = await filmOf(path), film = { events }; assert.ok(length >= 19 && length <= 31, `${kind}: ${length} s`); assert.ok(events.every(([at], i) => !i || at >= events[i - 1][0]));
    const lines = readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)), main = lines.flatMap((l) => (l.type === "assistant" ? l.message.content : [])).filter((p) => p.type === "tool_use").length;
    assert.equal(counts.calls, main + 6 + 9); assert.equal(counts.files, 3 + 4); assert.equal(counts.agents, 2); assert.deepEqual([counts.added, counts.removed], [12 + 5 + 4 * 20 + 4 * 6, 4 + 9 + 4 * 2 + 4]); assert.equal(counts.messages, 2);
    const plates = of(film, "session").filter((e) => e.film).map((e) => parseInt(e.film.left, 10)); assert.equal(plates.at(-1), counts.calls, "every call is counted at the end"); assert.ok(plates.every((n, i) => !i || n >= plates[i - 1]));
    assert.ok(of(film, "tool.error").length); assert.ok(of(film, "tool.end").some((e) => e.note === "passed")); assert.equal(of(film, "rest.start").length, 1); assert.equal(of(film, "minion.start").length, 2);
    assert.equal(of(film, "goal.end").length, kind === "broken-end" ? 0 : 1, "no light when the last test failed"); assert.equal(of(film, "goal.set").length, kind === "goal" ? 1 : 0); assert.match(of(film, "session").at(-1).card.facts.flat().join(" "), /tool calls 7 files changed 2 subagents .* agent time/);
    const game = createGame(); for (const [, e] of events) game.send(e); assert.equal(game.state.tools.size, 0, "no call is left open"); assert.equal(game.state.minions.size, 0);
    // The light needs a full well, and the numbers that grow end where the last picture stands
    const at = events.findIndex(([, e]) => e.type === "goal.end"), rows = (e) => (1 - e.health) * 16.5, heights = events.filter(([, e]) => e.type === "usage"); if (at > 0) assert.ok(rows(events.slice(0, at).findLast(([, e]) => e.type === "usage")[1]) > 15, "full when the goal is reached"); const low = events.findIndex(([, e]) => e.type === "rest.end"); assert.ok(rows(events.slice(0, low).findLast(([, e]) => e.type === "usage")[1]) < 3, "a compaction empties it"); assert.ok(heights.every(([t, e], i) => !i || rows(e) - rows(heights[i - 1][1]) < 1), "it never jumps up");
    const last = of(film, "session").filter((e) => e.film).at(-1).film.facts; for (const f of last) assert.ok(of(film, "session").at(-1).card.facts.some((g) => g.join() === f.join()), f.join(" "));
  }
});
test("nothing private in it, and with words only the named things", async (t) => {
  const path = writeSession(box(t)), plain = JSON.stringify(await filmOf(path)); assert.doesNotMatch(plain, /SECRET|folder|branch|npm|\/src/i); assert.match(plain, /file 1\.ts/); assert.match(plain, /The first message, 13 words/);
  const said = JSON.stringify(await filmOf(path, { words: true })); assert.match(said, /SECRET please repair/); assert.match(said, /SECRET-retry\.ts/); assert.doesNotMatch(said, /SECRET (output|run|summary|the timer|done|task)|\/SECRET|SECRET-branch|mcp__/);
});
test("a test command counts only when its result is the result of the tests", () => {
  for (const c of ["npm test", "pnpm run test -- retry", "cd /x/y && npx vitest run", "python -m pytest -q 2>&1", "cargo test", "CI=1 yarn test", "go test ./...", "npm test > out.txt"]) assert.ok(isTest(c), c);
  for (const c of ["npm test | tail", "npm test; echo done", "npm test || true", "npm run build", "echo npm test", "npm test &", "npm install && npm test", "", "cat test.js"]) assert.ok(!isTest(c), c);
});
test("what is not understood is said", async (t) => {
  const dir = box(t), put = (n, text) => { writeFileSync(join(dir, n), text); return join(dir, n); }, says = async (path, is) => { const e = await filmOf(path).then(() => null, (e) => e); assert.ok(e instanceof FilmError, `${path}: ${e}`); assert.match(e.message, is); };
  await says(put("a.jsonl", "hello\nyou\n"), /not a Claude Code session/); await says(put("b.jsonl", '{"type":"other"}\n'), /not a Claude Code session, or its format is a new one/); await says(join(dir, "none.jsonl"), /There is no session at/);
  const text = readFileSync(writeSession(dir), "utf8"); await says(put("c.jsonl", text.replaceAll('"tool_result"', '"other"')), /format is a new one/); await says(put("d.jsonl", text.replace(/"timestamp":"[^"]*",/g, "")), /no times|not a Claude Code session/); await says(put("e.jsonl", text.split("\n").map((l, i) => (i % 5 ? l : l.slice(0, 40))).join("\n")), /damaged/);
});
test("the last finished session of the folder", async (t) => {
  const dir = box(t), was = process.env.CLAUDE_CONFIG_DIR; process.env.CLAUDE_CONFIG_DIR = dir; t.after(() => { if (was === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = was; });
  const here = join(dir, "projects", "-w-my-shop"), old = Date.now() / 1000 - 5000; await assert.rejects(findSession(undefined, "/w/my.shop"), /There is no Claude Code session of this folder/); mkdirSync(here, { recursive: true }); for (const [n, at] of [["one", old], ["two", old + 900], ["now", Date.now() / 1000]]) { writeFileSync(join(here, `${n}.jsonl`), "x".repeat(3000)); utimesSync(join(here, `${n}.jsonl`), at, at); }
  assert.equal(await findSession(undefined, "/w/my.shop"), join(here, "two.jsonl")); assert.equal(await findSession("one", "/w/my.shop"), join(here, "one.jsonl")); await assert.rejects(findSession("../../x", "/w/my.shop"), /There is no session/);
});
test("the launcher shows it without any agent", async (t) => {
  const dir = box(t), env = alone(dir), path = writeSession(join(dir, "s")), launcher = new URL("../bin/worst-harness.mjs", import.meta.url).pathname; mkdirSync(join(dir, "page")); writeFileSync(join(dir, "page/index.html"), "a page");
  for (const n of ["claude", "codex"]) writeFileSync(join(dir, "programs", n), `#!/bin/sh\ntouch "${dir}/called"\n`);
  const start = (args) => { const p = spawn(process.execPath, [launcher, "--no-open", "--no-build", ...args], { cwd: dir, env: { ...env, OUT: join(dir, "page") } }); let out = ""; p.stdout.on("data", (d) => { out += d; }); p.stderr.on("data", (d) => { out += d; }); const end = new Promise((r) => p.on("exit", r)); return { p, end, get out() { return out; } }; };
  const a = start(["--film", path]); t.after(() => a.p.kill()); for (let i = 0; i < 100 && !/http/.test(a.out); i++) await new Promise((r) => setTimeout(r, 50)); const url = new URL(/http\S+/.exec(a.out)[0]); assert.match(a.out, /a film of \d\d seconds/); assert.equal(url.hash, "#blocks-film");
  const cookie = (await fetch(url)).headers.get("set-cookie").split(";")[0], film = await (await fetch(`${url.origin}/film.json`, { headers: { cookie } })).json(); assert.equal(film.card.command, "npx worst-harness"); assert.doesNotMatch(JSON.stringify(film), /SECRET/); assert.equal((await fetch(`${url.origin}/film.json`)).status, 403, "only for the person who has the address");
  a.p.kill("SIGINT"); assert.equal(await a.end, 0); assert.ok(!existsSync(join(dir, "called")), "no agent is asked anything");
  for (const [args, says] of [[["--film", "nothing"], /There is no session at/], [["--film"], /There is no Claude Code session of this folder/], [["--film", "--demo"], /Choose one/], [["--film", "--agent", "codex"], /Claude Code only/], [["more"], /"more" is not understood/]]) { const b = start(args); assert.equal(await b.end, 1); assert.match(b.out, says); }
});
