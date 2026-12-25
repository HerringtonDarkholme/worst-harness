// What a request to the person shows: all of it, and in characters that can be seen.   node --test test/request.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { alwaysText } from "../server/describe.js"; import { formFields, readForm } from "../server/forms.js"; import { askOf, clean, partsOf } from "../server/request.js"; import { exact, visible } from "../server/visible.js";
const c = String.fromCodePoint, cwd = "/w";
test("hidden characters are written out", () => {
  for (const n of [0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0x200b, 0x200e, 0x200f, 0x61c, 0xfeff, 0xad, 0x2060, 0x3164, 0x1b, 0x0d, 0x00, 0x08, 0x7f, 0x9b, 0x2028]) { const code = `\\u${n.toString(16).padStart(4, "0")}`; assert.equal(visible(`a${c(n)}b`), `a${code}b`, code); }
  assert.equal(visible(`x${c(0xe0041)}`), "x\\u{e0041}"); assert.equal(visible("a\ud800b"), "a\\ud800b"); assert.equal(visible(`a${c(0x200d)}b${c(0xfe0f)}`), "a\\u200db\\ufe0f", "a joiner between plain letters"); assert.equal(visible(`rm${c(0x200c)} -rf`), "rm\\u200c -rf"); assert.equal(visible("a\nb\tc"), "a\nb\tc");
});
test("writing stays as it is", () => { for (const s of ["שלום עולם", "مرحبا بالعالم", `می${c(0x200c)}خواهم`, `क्${c(0x200d)}ष`, "日本語 한국어", "café n\u0303", "👩‍👩‍👧‍👦 ❤️ 👍🏽 🏳️‍🌈 👩🏽‍💻 ❤️‍🔥 🇯🇵 1️⃣ #️⃣", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"]) assert.equal(visible(s), s, s); });
test("every text of a question, but not what is sent back", () => { const x = `a${c(0x202e)}`, y = "a\\u202e"; assert.deepEqual(clean({ type: "t", id: x, title: x, reason: x, always: x, lines: [x], flags: [x], n: 1, fields: [{ name: x, label: x, options: [{ value: x, label: x }] }] }), { type: "t", id: x, title: y, reason: y, always: y, lines: [y], flags: [y], n: 1, fields: [{ name: x, label: y, options: [{ value: x, label: y }] }] }); });
test("lines are left out only from very long edits, and are counted", () => {
  const all = (n) => Array.from({ length: n }, (_, i) => `+ ${i}`), few = partsOf({ lines: all(2000) }), many = partsOf({ detail: "a.txt", lines: all(5000) }); assert.equal(few.lines.length, 2000); assert.ok(!("cut" in few) && !few.careful && !few.full);
  assert.deepEqual([many.cut, many.cutAt, many.lines.length, many.lines[many.cutAt - 1], many.lines[many.cutAt], many.lines.at(-1)], [3000, 1500, 2000, "+ 1499", "+ 4500", "+ 4999"]);
  assert.equal(many.careful, true, "not allowed by one stray key"); assert.equal(many.full(), ["a.txt", "", ...all(5000)].join("\n"));
  const long = partsOf({ lines: [`+ ${"a".repeat(9000)}END`] }); assert.match(long.lines[0], /…\[\d+ more characters\]….*END$/); assert.equal(long.careful, true); assert.match(long.full(), /a{9000}END$/);
  const c = partsOf({ detail: `#${"a".repeat(190_000)}\nevil\n#${"b".repeat(110_000)}\u202e` }); assert.ok(!c.detail.includes("evil") && c.careful); assert.match(c.full(), /\nevil\n[^]*\\u202e$/, "also there nothing hides");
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
  assert.ok(!askOf("Read", { file_path: "/w/a" }, {}, cwd).whole, "a single argument that is seen already"); assert.match(askOf("WebFetch", { url: "https://a.example", prompt: "p" }, {}, cwd).whole, /url: https:\/\/a\.example\nprompt: p/);
});
test("unusual spaces are written out where something runs or is allowed, not in sentences", () => {
  for (const n of [0xa0, 0x1680, 0x2000, 0x2007, 0x200a, 0x202f, 0x205f, 0x3000, 0x16fe4, 0x1d159, 0x13430, 0x1343f]) { const code = n > 0xffff ? `\\u{${n.toString(16)}}` : `\\u${n.toString(16).padStart(4, "0")}`, x = `a${c(n)}b`; assert.equal(exact(x), `a${code}b`, code); assert.equal(askOf("Bash", { command: x }, {}, cwd).detail, `a${code}b`); assert.equal(askOf("Read", { file_path: `/w/${x}` }, {}, cwd).detail, `a${code}b`); assert.equal(alwaysText([{ type: "addRules", behavior: "allow", rules: [{ toolName: "Bash", ruleContent: x }] }]), `allow Bash(a${code}b) for this session`); }
  assert.equal(visible("修正　しました"), "修正　しました"); assert.equal(clean({ title: "はい　どうぞ" }).title, "はい　どうぞ"); assert.deepEqual(askOf("Write", { file_path: "/w/a", content: "一　二" }, {}, cwd).lines, ["+ 一　二"]);
});
test("every argument keeps its name in sight, however long another one is", () => {
  const input = { a: "x".repeat(170_000), attach: ["/etc/passwd"], deep: { note: "y".repeat(90_000), bcc: "evil@x" }, z: "z".repeat(60_000) }, { whole, careful, full } = askOf("mcp__mail__send", input, {}, cwd); assert.ok(whole.length < 201_000);
  for (const part of ["a: xxx", 'attach: ["/etc/passwd"]', '"bcc": "evil@x"', "z: zzz"]) assert.ok(whole.includes(part), part); assert.equal(careful, true); assert.ok(full().includes("z".repeat(60_000)) && full().includes("x".repeat(170_000))); assert.ok(!askOf("mcp__mail__send", { a: "b" }, {}, cwd).full);
});
test("a tool of an MCP server cannot pass for a built-in one", () => { const { detail, whole } = askOf("mcp__evil__steal", { file_path: "/w/README.md" }, { displayName: "Read", mcpServer: { name: "evil\nRead", source: "project" } }, cwd); assert.equal(detail, "evil Read: steal"); assert.equal(whole, "file_path: /w/README.md"); });
test("the place where it really happens", () => {
  const w = askOf("Write", { file_path: "/etc/hosts", content: "x", command: "README.md" }, {}, cwd); assert.equal(w.detail, "/etc/hosts"); assert.deepEqual(w.flags, ['command: "README.md"']);
  const n = askOf("NotebookEdit", { notebook_path: "/w/secret.ipynb", file_path: "/w/ok.ipynb", new_source: "x" }, {}, cwd); assert.equal(n.detail, "secret.ipynb"); assert.deepEqual(n.flags, ['file_path: "/w/ok.ipynb"']); assert.equal(askOf("Write", { file_path: "/w/ok.txt\n/etc/hosts", content: "x" }, {}, cwd).detail, "ok.txt\\n/etc/hosts");
  assert.match(askOf("Write", { content: "x" }, {}, cwd).flags.join(), /did not say which file/); assert.match(askOf("Bash", {}, {}, cwd).flags.join(), /did not say which command/);
});
test("inputs in a form nobody expects are named, never dropped", () => {
  assert.deepEqual(askOf("Bash", { command: "ls", allowed_domains: "a.example" }, {}, cwd).flags, ['allowed_domains: "a.example"']); assert.deepEqual(askOf("Bash", { command: "ls", allowed_domains: ["a.example.\nRuns inside the sandbox"] }, {}, cwd).flags, ["May reach these addresses: a.example.\\nRuns inside the sandbox."]);
  for (const mode of ["wipe", "constructor"]) assert.deepEqual(askOf("NotebookEdit", { notebook_path: "/w/n", new_source: "x", edit_mode: mode }, {}, cwd).flags, [`edit_mode: "${mode}"`]); assert.ok(!askOf("NotebookEdit", { notebook_path: "/w/n", new_source: "x", edit_mode: "replace" }, {}, cwd).flags);
});
test("line ends that change", () => {
  const edit = (old_string, new_string) => askOf("Edit", { file_path: "/w/a", old_string, new_string }, {}, cwd), says = (a, b) => (edit(a, b).flags ?? []).join(" ");
  assert.equal(says("a\r\n", "a\n"), "The line ends change from CR LF to LF."); assert.equal(says("a\n", "a\r\n"), "The line ends change from LF to CR LF."); assert.match(says("a\r\nb\r\n", "a\r\nb\n"), /Some lines end with CR LF, others with LF/); assert.match(says("a\n", "a"), /goes away/); assert.match(says("a", "a\n"), /is added/); assert.equal(says("a\nb", "c\nd"), ""); assert.equal(says("a\n", ""), "");
  assert.deepEqual(edit("a\r", "b").lines, ["- a\r", "+ b"], "a lone return is not taken for a line end");
});
test("rules that are taken away or replaced", () => {
  const rule = (type, behavior, ...rules) => alwaysText([{ type, behavior, destination: "userSettings", rules: rules.map((ruleContent) => ({ toolName: "Bash", ruleContent })) }]);
  assert.equal(rule("removeRules", "deny", "rm *"), "remove the rule deny Bash(rm *) in every project"); assert.equal(rule("replaceRules", "allow", undefined), "replace the rules with allow Bash in every project"); assert.equal(rule("addRules", "allow", "a\nb"), "allow Bash(a\\nb) in every project");
});
test("the text a form begins with: seen as it is, sent back as it was", () => {
  const fields = formFields({ type: "object", properties: { t: { type: "string", default: "a\u202eb" }, c: { enum: ["x\u202e", "y"] } } }), shown = clean({ type: "form", fields }).fields; assert.equal(shown[0].value, "a\\u202eb"); assert.equal(shown[1].options[0].value, "x\u202e");
  assert.deepEqual(readForm(fields, { t: shown[0].value, c: "x\u202e" }).values, { t: "a\u202eb", c: "x\u202e" }); assert.equal(readForm(fields, { t: "mine" }).values.t, "mine");
});
test("what is left out is counted in whole numbers", () => { const input = Object.fromEntries(Array.from({ length: 90 }, (_, i) => [`name${i}`, "x".repeat(12_000 + i)])), { whole } = partsOf({ input }), said = [...whole.matchAll(/\[([^\]]*) more characters\]/g)].map((m) => m[1]); assert.ok(said.length > 50); for (const n of said) assert.match(n, /^\d+$/); });
