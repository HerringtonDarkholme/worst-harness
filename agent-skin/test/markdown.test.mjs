// Markdown as data: what becomes a block, what stays a letter, and that nothing flickers while it is written.   node test/markdown.test.mjs
import assert from "node:assert/strict"; import { bare, cells, createReader, inline, piece, read } from "../src/engine/markdown.js";
const spent = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }; // the time this test has computed, in ms: it does not grow because the computer is busy with something else
const I = (t, open) => inline(t, open).map((x) => { const f = ["b", "i", "s", "code", "img"].filter((k) => x[k]).join("+"), l = x.link ? `>${x.url ?? "?"}` : ""; return f || l ? `<${f}${l}:${x.text}>` : x.text; }).join("");
const flat = (b) => (b.spans ?? b.rows?.flat(2) ?? []).map((x) => x.text).join("") + (b.lines ?? []).join("\n"), B = (t, open) => read(t, open).map((b) => `${b.gap ? "~" : ""}${">".repeat(b.quote)}${b.type}${b.level || ""}${b.mark ? `(${b.mark}${b.task === null ? "" : b.task ? "x" : "o"})` : ""}:${b.rows === null ? `...${b.count}` : flat(b)}`);
for (const [t, want] of [
  ["a **b** c", "a <b:b> c"], ["__two words__ and _one_", "<b:two words> and <i:one>"], ["***both***", "<b+i:both>"], ["~~gone~~ ~5 minutes ~/x", "<s:gone> ~5 minutes ~/x"], ["**a *b* `c`**", "<b:a ><b+i:b><b: ><b+code:c>"], ["(**bold**), \"*it*\"", "(<b:bold>), \"<i:it>\""], ["**Note**: x", "<b:Note>: x"],
  ["snake_case_name, __init__.py, _private and __proto__", "snake_case_name, __init__.py, _private and __proto__"], ["*.js, src/**/*.ts, **/*.md, 2*3*4, 2**3**4, a * b * c", "*.js, src/**/*.ts, **/*.md, 2*3*4, 2**3**4, a * b * c"], ["*args, **kwargs", "*args, **kwargs"], ["C:\\_foo\\bar and foo\\_bar and \\*x\\*", "C:\\_foo\\bar and foo_bar and *x*"],
  ["see src/a.js:12, a.ts:3:9 and ./b/c_d_e.py", "see <code:src/a.js:12>, <code:a.ts:3:9> and <code:./b/c_d_e.py>"], ["and/or, TCP/IP, e.g. this, 1/2", "and/or, TCP/IP, e.g. this, 1/2"], ["app/[id]/page.tsx", "<code:app/[id]/page.tsx>"], ["`a*b*` ``x`y``", "<code:a*b*> <code:x`y>"], ["a ` b", "a ` b"],
  ["[docs](https://a.dev/x_(y) \"title\")!", "<>https://a.dev/x_(y):docs>!"], ["https://a.dev/x_y_z?q=1. Then", "<>https://a.dev/x_y_z?q=1:https://a.dev/x_y_z?q=1>. Then"], ["**https://a.dev**", "<b>https://a.dev:https://a.dev>"], ["<https://a.dev/b>", "<>https://a.dev/b:https://a.dev/b>"], ["![a cat](x.png) ![](y.png)", "<img:a cat> <img:picture>"], ["arr[0] [x] [y][z]", "arr[0] [x] [y][z]"], ["[a.js](src/a.js#L3)", "<>src/a.js#L3:a.js>"],
  ["<b>x</b> <img src=x onerror=alert(1)> &amp;", "<b>x</b> <img src=x onerror=alert(1)> &amp;"], ["これは**重点：**です", "これは<b:重点：>です"], ["使用`npm`运行。", "使用<code:npm>运行。"], ["", ""],
]) assert.equal(I(t), want, t);
for (const [t, want] of [["a **b c", "a <b:b >"], ["a **b*", "a <b:b>"], ["a **", "a "], ["a *it", "a "], ["see [do", "see "], ["see [docs](http", "see <>?:docs>"], ["x `co", "x <code:co>"], ["x `", "x "], ["go https://a.dev/x.", "go <>?:https://a.dev/x>"], ["half a wor", "half a "], ["wow!", "wow"], ["a *word that goes on and on for a while, longer than what is held ", "a word that goes on and on for a while, longer than what is held "]]) assert.equal(I(t, true), want, `open: ${t}`);
for (const [t, want] of [
  ["# One\n\ntext\n#### Four #", ["head:One", "~text:text", "head:Four"]], ["#123 is no heading\n#hash", ["text:#123 is no heading\n#hash"]], ["- a\n- b\n  - c\n    more\n- d", ["item(•):a", "item(•):b", "item1(•):c\nmore", "item(•):d"]], ["1. a\n1. b\n   1) c\n2. d", ["item(1.):a", "item(2.):b", "item1(1)):c", "item(3.):d"]], ["3. c\n\n   inside\n\n4. d\n\nout", ["item(3.):c", "~text1:inside", "~item(4.):d", "~text:out"]],
  ["- [ ] a\n- [x] b\n- [z] c", ["item(•o):a", "item(•x):b", "item(•):[z] c"]], ["> a\n> b\n>\n> - c\n>> d", [">text:a\nb", "~>item(•):c", ">>text:d"]], ["a\n---\nb\n***", ["text:a", "rule:", "text:b", "rule:"]], ["```js {1}\nif (a) {\n  b\n```\nx", ["code:if (a) {\n  b", "text:x"]], ["- a\n  ```\n  x\n    y\n  ```\n- b", ["item(•):a", "code1:x\n  y", "item(•):b"]], ["~~~\n```\n~~~", ["code:```"]], ["```\nnever closed\n**a**", ["code:never closed\n**a**"]],
  ["| a | b |\n|:-:|--:|\n| 1 | `x|y` |\n| 2 |\nend", ["table:ab1x|y2", "text:end"]], ["a | b\n--|--\n1 | 2", ["table:ab12"]], ["| no table\nx", ["text:| no table\nx"]], ["a | b, and c", ["text:a | b, and c"]], ["<div>\n**a**\n</div>", ["text:<div>\na\n</div>"]], ["", []], ["\n\nx", ["text:x"]], ["-5 is a number\n- 5", ["text:-5 is a number", "item(•):5"]],
]) assert.deepEqual(B(t), want, t);
assert.deepEqual(read("| a | b |\n|:-:|--:|\n| 1 | 2 |")[0].align, ["center", "right"]); assert.deepEqual(cells("| a \\| b | `c|d` | |"), ["a | b", "`c|d`", ""]); assert.equal(read("```TSX\nx\n```")[0].lang, "tsx"); assert.equal(bare("**a** `b` [c](d)"), "a b c");
{ const t = "**One. Two.** Three. *four"; assert.equal(piece(t, 0, 6, 0), "**One.**"); assert.equal(piece(t, 7, 13, 0), "**Two.**"); assert.equal(piece(t, 14, 20, 0), "Three."); assert.equal(piece(t, 14, 26, 0), "Three. *four"); }

// Written letter by letter: no mark is ever seen, what is above does not change, and the end is the same as read at once.
export const SAMPLE = `# What I found

The retry timer was **shared**, so the *second* attempt cancelled the first: see src/payments/retry.ts:42 and \`clearTimeout\`. The old name was ~~retry_all_now~~. More in [the docs](https://example.com/docs/retry_(v2)?a=1 "Docs") or at https://example.com/x_y_z. Globs such as src/**/*.ts, *.js and 2*3*4 stay as they are; so do snake_case_names and __init__.py.

## What changed

1. A timer **for each attempt**
2. A test, with a long line of words that goes on and on for quite a while, so that it needs more than one line of the page
   - nested, with \`code\` in it
   - and ***another*** one
3. Done

- [x] Fix the timer
- [ ] Tell the team

> A quote with **bold** words.
> Second line.

\`\`\`ts
// one timer per attempt
export const retry = async (n: number) => {
  const text = "a \`b\` **c**"; /* not bold */
  for (let i = 0; i < n; i++) await wait(2 ** i * 100);
};
\`\`\`

### Numbers

| Case | Before | After |
|:-----|:------:|------:|
| \`checkout\` | 3 failed | **0** |
| refund \\| all | 1 failed | 0 |

![A chart of the failures](chart.png)

---

「再試行」の**タイマー**が共有されていました。\`src/retry.ts\` を直しました。重试现在**各自**有计时器。

All done.`;
const RAW = /\*\*|~~|^#|^\s*>|\]\(|\[[ x]\]|\|\s*:?-|^-{2}/m, TICK = /`/;
{
  const grow = createReader(), end = read(SAMPLE); let was = [], seen = "";
  for (let n = 0; n <= SAMPLE.length; n++) {
    const text = SAMPLE.slice(0, n), now = grow(text, true); assert.deepEqual(now, read(text, true), `read bit by bit or at once, at ${n}`);
    for (const b of now) { if (b.type === "code") { assert.ok(!b.lines.some((l) => /^`+$/.test(l)), `a fence is seen at ${n}`); continue; } const said = flat(b).replace(/src\/\*[*./ts]*/, "").replace("| all", ""); assert.ok(!RAW.test(said) && !TICK.test(said), `a mark is seen at ${n}: ${JSON.stringify(flat(b).slice(-60))}`); }
    for (let k = 0; k < was.length - 1; k++) assert.deepEqual({ ...now[k], open: 0 }, { ...was[k], open: 0 }, `block ${k} changed at ${n}`); assert.ok(now.length >= was.length, `a block is lost at ${n}`);
    const last = now.length === was.length ? now.at(-1) : null; if (last?.spans) assert.ok(flat(last).startsWith(flat(was.at(-1))), `letters are taken back at ${n}: ${flat(was.at(-1)).slice(-30)} | ${flat(last).slice(-30)}`); was = now;
    // What is said already keeps its looks too.
    if (last?.spans) { const look = (b) => b.spans.map((x) => [x.text, ["b", "i", "s", "code", "link", "img"].filter((k) => x[k]).join()]), a = look({ spans: JSON.parse(seen || "[]") }), z = look(last); a.slice(0, -1).forEach((x, i) => assert.deepEqual(z[i], x, `looks change at ${n}`)); if (a.length) assert.equal(z[a.length - 1][1], a.at(-1)[1], `looks change at ${n}`); } seen = now.at(-1)?.spans ? JSON.stringify(now.at(-1).spans) : "";
  }
  assert.deepEqual(grow(SAMPLE, false), end); assert.equal(end.filter((b) => b.type === "table")[0].rows.length, 3); assert.deepEqual(end.map((b) => b.type).join(" "), "head text head item item item item item item item text code head table text rule text text");
}
{ // a block that did not change is the same object, and a long text costs little
  const r = createReader(), a = r("one\n\ntwo\n\nthr", true), b = r("one\n\ntwo\n\nthree", true); assert.equal(a[0], b[0]); assert.equal(a[1], b[1]); const long = Array.from({ length: 60 }, () => SAMPLE).join("\n\n"), g = createReader(); g(long.slice(0, -400), true); const t = spent(); for (let n = 399; n > 0; n--) g(long.slice(0, -n), true); const ms = (spent() - t) / 399; assert.ok(ms < 1, `${ms.toFixed(2)} ms for a step`); console.log(`markdown: ${ms.toFixed(3)} ms a step in ${long.length} letters`);
}
for (const junk of ["[".repeat(3000), "**".repeat(3000), "`".repeat(3000), "* ".repeat(3000), "> ".repeat(200), "|".repeat(3000), "[a](".repeat(1500), "_a ".repeat(3000), "![".repeat(2000), "~~a".repeat(2000)]) { const t = spent(); read(junk); read(junk, true); assert.ok(spent() - t < 400, `slow: ${junk.slice(0, 6)} ${spent() - t}`); }
console.log("markdown: passed");
// A single star that nothing ends never slants its line, neither while it is written nor afterwards; one that is ended does.
{ const line = "the call takes *args and passes them on to the next function without a look at them", slants = (t, open) => read(t, open).some((b) => b.spans?.some((x) => x.i)); for (let i = 1; i <= line.length; i++) assert(!slants(line.slice(0, i), true), line.slice(0, i)); assert(!slants(line, false)); assert(slants("it is *very clear that this whole sentence is meant to be said with weight* here", true)); }
