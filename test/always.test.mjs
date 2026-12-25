// What "always" may offer. The suggestions are copied from real answers of Claude Code.   node test/always.test.mjs
import assert from "node:assert/strict"; import { alwaysText, lasting } from "../server/describe.js";
const rule = (...contents) => ({ type: "addRules", rules: contents.map((ruleContent) => ({ toolName: "Bash", ruleContent })), behavior: "allow", destination: "localSettings" }), mode = { type: "setMode", mode: "acceptEdits", destination: "session" };
const chain = "rm -rf ./x && npm run build && curl -sS -X POST http://127.0.0.1:9/none -d x";
assert.equal(lasting(chain, { suggestions: [rule("rm -rf ./x", "npm run *", "curl -sS -X POST http://127.0.0.1:9/none -d x")] }), null, "a rule for each part is not offered");
for (const c of ["npm run build && node --version", "npm run build | tee build.log", "a; b", "a & b", "a\nb", "echo $(rm x)", "echo `rm x`", "diff <(a) <(b)", "npm run build || true"]) assert.equal(lasting(c, { suggestions: [rule("npm run *")] }), null, c);
assert.deepEqual(lasting(chain, { suggestions: [rule(chain)] }), [rule(chain)], "a rule for exactly the chain");
assert.equal(lasting(chain, { suggestions: [rule(chain), { type: "addDirectories", directories: ["/"], destination: "session" }] }), null);
const one = [rule("npm run *"), mode]; assert.deepEqual(lasting("npm run build", { suggestions: one }), [one[0]], "whole and unchanged, without the mode"); assert.equal(alwaysText(lasting("npm run build", { suggestions: one })), "allow Bash(npm run *) in this project");
assert.equal(lasting("npm run build", { suggestions: one, defaultToNo: true }), null); assert.equal(lasting("npm run build", { suggestions: one, suppressAlwaysAllowRule: true }), null); assert.equal(lasting("npm run build", { suggestions: [mode] }), null); assert.equal(lasting("npm run build", {}), null);
assert.ok(lasting(undefined, { suggestions: [{ ...rule("x"), rules: [{ toolName: "Edit", ruleContent: "/src/**" }] }] }), "other tools as before"); console.log("always: passed");
