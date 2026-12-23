// Which server the launcher starts: the installed copy beside the page with --no-build, otherwise the one of the source.   node test/installed.test.mjs
import assert from "node:assert/strict"; import { spawnSync } from "node:child_process"; import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test";
const launcher = new URL("../bin/night-shift.mjs", import.meta.url), { OUT, ...env } = process.env;
test("the installed server goes with the installed page", () => {
  const dir = mkdtempSync(join(tmpdir(), "night-shift-")), put = (f, text) => { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), text); }, says = (which) => `export const start = async () => { console.log("server: ${which}"); process.exit(0); };`;
  const run = (args, more) => /server: (.*)/.exec(spawnSync(process.execPath, [join(dir, "bin/night-shift.mjs"), "--no-open", ...args], { cwd: dir, env: { ...env, ...more }, encoding: "utf8", timeout: 20_000 }).stdout)?.[1];
  try {
    mkdirSync(join(dir, "bin")); cpSync(launcher, join(dir, "bin/night-shift.mjs")); put("package.json", '{"type":"module"}'); put("server/index.js", says("source")); put("dist/index.html", "page"); put("other/index.html", "page");
    assert.equal(run(["--no-build"]), "source", "no installed copy");
    put("dist/server/index.js", says("installed")); put("other/server/index.js", says("other"));
    assert.equal(run(["--no-build"]), "installed"); assert.equal(run([]), "source", "with a build"); assert.equal(run(["--no-build"], { OUT: "other" }), "other", "beside the page that is served");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
