// What a finished subagent says first, in one plain sentence.   node test/gist.test.mjs
import assert from "node:assert/strict"; import { clip, gist } from "../src/engine/tale.js";
for (const [text, want] of [
  ["The folder `/private/tmp/a/b/smoke-dir` is empty. `ls -la` shows only `.` and `..`.", "The folder smoke-dir is empty."],
  ["Files directly in /private/tmp/a/b/smoke-dir: 0\nSubfolders directly in that folder: 0", "Files directly in smoke-dir: 0"],
  ["## Summary\n\nThe **retry timer** is shared, e.g. in `src/retry.ts`. Fix it.", "The retry timer is shared, e.g. in src/retry.ts."],
  ["Here are the files:\n\n- **a.txt**: a note\n- b.txt", "Here are the files: a.txt: a note"], ["Done.\n\nThere are 3 files here. More.", "Done. There are 3 files here."],
  ["**Result**\n\n1. The [test](https://a.dev/x/y/z) waits. Then more.", "The test waits."], ["| a | b |\n|--|--|\n| 1 | 2 |\n\nTwo rows in all.", "Two rows in all."], ["```\nexit 1\n```", "exit 1"], ["# Only a title", "Only a title"], ["See https://a.dev/one/two/three/four for all.", "See https://a.dev/one/two/three/four for all."],
  ["フォルダは空です。ファイルはありません。詳しくは次の通りです。", "フォルダは空です。"], ["The mock resolves before the timer", "The mock resolves before the timer"], ["The files are:", "The files are"], ["", ""],
]) assert.equal(gist(text), want);
assert.equal(clip("one two three four", 12), "one two…"); assert.equal(clip("one two three", 7), "one two…"); assert.equal(clip("short", 7), "short"); assert.equal(clip("x".repeat(50), 10), `${"x".repeat(10)}…`);
console.log("gist: passed");
