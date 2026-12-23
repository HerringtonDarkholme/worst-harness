// What a request to the person shows: all of it, and in characters that can be seen.   node --test test/request.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { askOf, clean, cutLines, visible, wholeInput } from "../server/request.js";
const c = String.fromCodePoint, cwd = "/w";
test("hidden characters are written out", () => {
  for (const n of [0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0x200b, 0x200e, 0x200f, 0x61c, 0xfeff, 0xad, 0x2060, 0x3164, 0x1b, 0x0d, 0x00, 0x08, 0x7f, 0x9b, 0x2028]) { const code = `\\u${n.toString(16).padStart(4, "0")}`; assert.equal(visible(`a${c(n)}b`), `a${code}b`, code); }
  assert.equal(visible(`x${c(0xe0041)}`), "x\\u{e0041}"); assert.equal(visible("a\ud800b"), "a\\ud800b"); assert.equal(visible(`a${c(0x200d)}b${c(0xfe0f)}`), "a\\u200db\\ufe0f", "a joiner between plain letters"); assert.equal(visible(`rm${c(0x200c)} -rf`), "rm\\u200c -rf"); assert.equal(visible("a\nb\tc"), "a\nb\tc");
});
test("writing stays as it is", () => { for (const s of ["שלום עולם", "مرحبا بالعالم", `می${c(0x200c)}خواهم`, `क्${c(0x200d)}ष`, "日本語 한국어", "café n\u0303", "👩‍👩‍👧‍👦 ❤️ 👍🏽 🏳️‍🌈 👩🏽‍💻 ❤️‍🔥 🇯🇵 1️⃣ #️⃣", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"]) assert.equal(visible(s), s, s); });
test("every text of a question, but not what is sent back", () => { const x = `a${c(0x202e)}`, y = "a\\u202e"; assert.deepEqual(clean({ type: "t", id: x, title: x, reason: x, always: x, lines: [x], flags: [x], n: 1, fields: [{ name: x, label: x, options: [{ value: x, label: x }] }] }), { type: "t", id: x, title: y, reason: y, always: y, lines: [y], flags: [y], n: 1, fields: [{ name: x, label: y, options: [{ value: x, label: y }] }] }); });
test("lines are left out only from very long edits, and are counted", () => {
  const all = (n) => Array.from({ length: n }, (_, i) => `+ ${i}`), few = cutLines(all(2000)), many = cutLines(all(5000)); assert.equal(few.lines.length, 2000); assert.ok(!("cut" in few));
  assert.deepEqual([many.cut, many.cutAt, many.lines.length, many.lines[many.cutAt - 1], many.lines[many.cutAt], many.lines.at(-1)], [3000, 1500, 2000, "+ 1499", "+ 4500", "+ 4999"]);
  const line = cutLines([`+ ${"a".repeat(9000)}END`]).lines[0]; assert.match(line, /…\[\d+ more characters\]….*END$/);
});
test("Claude Code: edits", () => {
  const w = askOf("Write", { file_path: "/w/a.py", content: Array.from({ length: 500 }, (_, i) => `x${i}`).join("\n") }, {}, cwd); assert.equal(w.lines.length, 500); assert.equal(w.detail, "a.py"); assert.ok(!w.cut && !w.flags && !w.whole);
  const n = askOf("NotebookEdit", { notebook_path: "/w/n.ipynb", new_source: "import os\nos.x()", edit_mode: "insert", cell_type: "code" }, {}, cwd); assert.deepEqual(n.lines, ["+ import os", "+ os.x()"]); assert.deepEqual(n.flags, ["Adds a new cell.", "The cell is code."]);
  assert.match(askOf("Edit", { file_path: "/w/a", old_string: "a", new_string: "b", replace_all: true }, {}, cwd).flags.join(), /every place/); assert.ok(!askOf("Edit", { file_path: "/w/a", old_string: "a", new_string: "b", replace_all: false }, {}, cwd).flags);
  const crlf = askOf("Write", { file_path: "/w/a", content: "a\r\nb\r\n" }, {}, cwd); assert.match(crlf.flags.join(), /Windows/); assert.ok(!crlf.lines.join("").includes("\r")); assert.ok(askOf("Write", { file_path: "/w/a", content: "ok\rX\r\n" }, {}, cwd).lines.join("").includes("\r"), "a lone return is never dropped");
});
test("Claude Code: flags, one line each", () => {
  const { flags, detail } = askOf("Bash", { command: "ls", description: "d", dangerouslyDisableSandbox: true, run_in_background: true, allowed_domains: ["a.example"], newThing: 5 }, { autoModeUnchecked: true, blockedPath: "/etc" }, cwd); assert.equal(detail, "ls");
  assert.deepEqual(flags, ["The safety check of auto mode did not run for this.", "Reaches a path that is not allowed yet: /etc", "Runs outside the sandbox.", "Runs in the background.", "May reach these addresses: a.example.", "newThing: 5"]); assert.ok(!askOf("Bash", { command: "ls", run_in_background: false }, {}, cwd).flags);
});
test("Claude Code: any other tool shows its whole input", () => {
  const { detail, whole } = askOf("mcp__mail__send", { to: "x", body: "one\nsubject: two", attach: ["/etc/passwd"], command: "ls" }, { title: "Claude wants to use mail" }, cwd); assert.equal(detail, "mail: send"); assert.equal(whole, 'to: x\nbody:\n  one\n  subject: two\nattach: ["/etc/passwd"]\ncommand: ls');
  assert.ok(!askOf("Read", { file_path: "/w/a" }, {}, cwd).whole, "a single argument that is seen already"); assert.match(askOf("WebFetch", { url: "https://a.example", prompt: "p" }, {}, cwd).whole, /url: https:\/\/a\.example\nprompt: p/); assert.match(wholeInput({ a: "x".repeat(300_000), b: "END" }), /more characters are not shown here[\s\S]*END$/);
});
