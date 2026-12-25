// Which server the launcher starts: the installed copy beside the page with --no-build, otherwise the one of the source.   node test/installed.test.mjs
import assert from "node:assert/strict"; import { spawnSync } from "node:child_process"; import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test"; import { alone } from "./pretend.mjs";
const launcher = new URL("../bin/worst-harness.mjs", import.meta.url);
test("the installed server goes with the installed page", () => {
  const dir = mkdtempSync(join(tmpdir(), "night-shift-")), put = (f, text) => { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), text); }, says = (which) => `export const start = async () => { console.log("server: ${which}"); process.exit(0); };`;
  const env = alone(dir), run = (args, more) => /server: (.*)/.exec(spawnSync(process.execPath, [join(dir, "bin/worst-harness.mjs"), "--no-open", ...args], { cwd: dir, env: { ...env, ...more }, encoding: "utf8", timeout: 20_000 }).stdout)?.[1];
  try {
    mkdirSync(join(dir, "bin")); cpSync(launcher, join(dir, "bin/worst-harness.mjs")); cpSync(new URL("../bin/night-shift.mjs", import.meta.url), join(dir, "bin/night-shift.mjs")); put("src/index.html", "a checkout"); for (const f of ["path.js", "find.js", "pass.js"]) cpSync(new URL(`../server/${f}`, import.meta.url), join(dir, "server", f)); put("server/sdk.js", "export const load = async () => {};"); put("package.json", '{"type":"module"}'); put("server/index.js", says("source")); put("dist/index.html", "page"); put("other/index.html", "page");
    assert.equal(run(["--no-build"]), "source", "no installed copy");
    put("dist/server/index.js", says("installed")); put("other/server/index.js", says("other"));
    assert.match(spawnSync(process.execPath, [join(dir, "bin/night-shift.mjs"), "--no-build", "--no-open"], { cwd: dir, env, encoding: "utf8", timeout: 20_000 }).stdout, /server: installed/, "the old name still starts it");
    assert.equal(run(["--no-build"]), "installed"); assert.equal(run([]), "source", "with a build"); assert.equal(run(["--no-build"], { OUT: "other" }), "other", "beside the page that is served");
    rmSync(join(dir, "src"), { recursive: true }); put("page/index.html", "page"); put("page/server/index.js", says("of the package")); rmSync(join(dir, "dist"), { recursive: true }); assert.equal(run(["--no-build"], { OUT: "other" }), "of the package", "OUT of some other tool means nothing to an installed package");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
