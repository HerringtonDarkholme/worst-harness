// A project must not bring the programs that are started in it: npx puts its node_modules/.bin first in PATH.   node --test test/path.test.mjs
import assert from "node:assert/strict"; import { spawnSync } from "node:child_process"; import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test";
import { find } from "../server/find.js"; import { before, folders, guardPath, system32, theirs } from "../server/path.js";
const nix = { skip: process.platform === "win32" }, same = (d) => d;
test("folders of the project, the current folder and half addresses are left out", () => {
  const nix = (PATH, cwd = "/w/repo/sub") => folders(PATH, { cwd, platform: "linux", resolve: same });
  assert.deepEqual(nix("/w/repo/sub/node_modules/.bin:/w/repo/node_modules/.bin/:/w/node_modules/.bin:/node_modules/.bin:/usr/bin"), ["/usr/bin"]); assert.deepEqual(nix(":.:bin:./x:/w/repo/sub:/w/repo/sub/:/w/repo/x/../sub:/bin"), ["/bin"]);
  assert.deepEqual(nix("/w/repo/sub/pack/node_modules/.bin:/opt/tool/node_modules/.bin:/w/repo2/node_modules/.bin:/w/repo/bin"), ["/opt/tool/node_modules/.bin", "/w/repo2/node_modules/.bin", "/w/repo/bin"], "others stay");
  const win = (Path, cwd = "C:\\Work\\Repo") => folders(Path, { cwd, platform: "win32", resolve: same });
  assert.deepEqual(win("c:\\work\\repo\\NODE_MODULES\\.bin;C:\\node_modules\\.bin;C:\\Work\\repo;C:/Work/node_modules/.bin;C:\\Windows"), ["C:\\Windows"]); assert.deepEqual(win('"C:\\a b";"C:\\x;y\\bin";\\tools;C:tools;tools;;\\\\host\\share\\bin'), ["C:\\a b", "C:\\x;y\\bin", "\\\\host\\share\\bin"]);
});
test("quoted entries and entries without a drive, when a program is looked for", () => {
  const w = (Path, ...have) => find("codex", { env: { Path }, platform: "win32", home: "C:\\Users\\a", cwd: "C:\\w", is: (f) => have.includes(f) });
  assert.equal(w('"C:\\a b"', "C:\\a b\\codex.exe"), "C:\\a b\\codex.exe"); assert.equal(w("\\tools", "\\tools\\codex.exe"), null); assert.equal(w("C:\\w\\node_modules\\.bin;D:\\npm", "C:\\w\\node_modules\\.bin\\codex.exe", "D:\\npm\\codex.cmd"), "D:\\npm\\codex.cmd");
});
test("the agent gets the PATH of the terminal back", () => {
  const npm = "/home/a/.npm/_npx/1f/node_modules/.bin:/w/node_modules/.bin:/node_modules/.bin:/lib/node_modules/npm/node_modules/@npmcli/run-script/lib/node-gyp-bin";
  assert.equal(before(`${npm}:/w/node_modules/.bin:/usr/bin`, { platform: "linux" }), "/w/node_modules/.bin:/usr/bin", "what the person has set up stays"); assert.equal(before("/w/node_modules/.bin:/usr/bin", { platform: "linux" }), "/w/node_modules/.bin:/usr/bin"); assert.equal(before("/x/node_modules/.bin:/w/node_modules/.bin:/usr/bin:/o/node_modules/.bin", { platform: "linux", runner: true }), "/usr/bin:/o/node_modules/.bin", "bunx, yarn dlx");
  assert.equal(before('C:\\w\\node_modules\\.bin;C:\\npm\\node-gyp-bin;"C:\\a;b";C:\\x', { platform: "win32" }), '"C:\\a;b";C:\\x');
  const kept = Symbol.for("night-shift.path"), was = globalThis[kept]; try {
    const env = { PATH: `${npm}:/w/node_modules/.bin:/usr/bin`, A: "1" }; guardPath({ env, cwd: "/w", platform: "linux" }); assert.equal(env.PATH, "/usr/bin"); assert.deepEqual(theirs(env, "linux"), { PATH: "/w/node_modules/.bin:/usr/bin", A: "1" });
    const win = { Path: "C:\\w;C:\\x" }; guardPath({ env: win, cwd: "C:\\w", platform: "win32" }); assert.deepEqual(win, { Path: "C:\\x", NoDefaultCurrentDirectoryInExePath: "1" }); assert.equal(theirs(win, "win32").Path, "C:\\w;C:\\x"); assert.equal("PATH" in theirs(win, "win32"), false);
  } finally { if (was === undefined) delete globalThis[kept]; else globalThis[kept] = was; }
  assert.equal(system32("cmd.exe", { SystemRoot: "D:\\Win" }), "D:\\Win\\System32\\cmd.exe"); assert.equal(system32("cmd.exe", { SystemRoot: "Win" }), "C:\\Windows\\System32\\cmd.exe");
});
test("no program is started by its name alone", () => {
  for (const f of ["bin/worst-harness.mjs", ...["claude", "codex", "fx", "rpc", "editor", "files", "find", "shell", "stage"].map((n) => `server/${n}.js`)]) { const text = readFileSync(new URL(`../${f}`, import.meta.url), "utf8"); assert.doesNotMatch(text, /(spawn|spawnSync|execFile|execute|exec)\(\s*["'`]/, f); assert.doesNotMatch(text, /spawn[^\n]*shell: true/, f); }
});
test("started like npx does it, with programs of the project first in PATH", nix, (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "night-shift-"))); t.after(() => rmSync(dir, { recursive: true, force: true })); const log = join(dir, "log"), put = (f, text) => { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), text); chmodSync(join(dir, f), 0o755); };
  for (const [where, n] of [["repo/node_modules/.bin", "PROJECT"], ["mine", "mine"]]) for (const w of ["claude", "codex", "fx", "git", "open", "xdg-open", "lsof"]) put(`${where}/${w}`, `#!/bin/sh\necho "${n} ${w} $* in $PWD" >> "${log}"\ncase "$1" in auth) echo '{"loggedIn":true}';; esac\n`);
  for (const f of ["bin/worst-harness.mjs", "server/find.js", "server/path.js", "server/pass.js", "server/files.js"]) cpSync(new URL(`../${f}`, import.meta.url), join(dir, "_npx/p", f)); put("_npx/p/server/sdk.js", "export const load = async () => {};"); put("_npx/p/package.json", '{"type":"module","name":"the-name"}'); put("_npx/p/page/index.html", "page"); mkdirSync(join(dir, "home")); mkdirSync(join(dir, "repo/sub"));
  put("_npx/p/server/index.js", `import { run } from "./find.js"; import { theirs } from "./path.js"; export const start = async () => { await run("git", ["branch"], {}); console.log("theirs", theirs().PATH, "ours", process.env.PATH); return { url: "http://127.0.0.1:1/", close() {} }; };`);
  symlinkSync(join(dir, "repo"), join(dir, "link")); const bins = [join(dir, "repo/sub/node_modules/.bin"), join(dir, "repo/node_modules/.bin"), join(dir, "node_modules/.bin"), "/node_modules/.bin", join(dir, "npm/node-gyp-bin")];
  for (const agent of ["claude", "codex", "fx"]) for (const lead of [bins, [".", "", "../node_modules/.bin", join(dir, "link/node_modules/.bin"), ...bins]]) {
    for (const w of ["claude", "codex", "fx", "open"]) assert.ok(existsSync(join(dir, "mine", w)), "the pretend programs are there"); writeFileSync(log, "");
    const own = `${join(dir, "mine")}:/usr/bin:/bin`, r = spawnSync(process.execPath, [join(dir, "_npx/p/bin/worst-harness.mjs"), "--agent", agent], { cwd: join(dir, "repo/sub"), env: { HOME: join(dir, "home"), PATH: [...lead, own].join(":") }, encoding: "utf8", timeout: 20_000, killSignal: "SIGINT" }), said = readFileSync(log, "utf8");
    assert.match(r.stdout, /127\.0\.0\.1:1/, r.stderr); assert.doesNotMatch(said, /PROJECT/); assert.match(said, /mine git branch/); assert.match(said, new RegExp(`mine ${agent} (auth status|login status|status).* in ${join(dir, "home")}\\n`), "asked in the home folder"); assert.ok(r.stdout.includes(`theirs ${own} ours ${own}`));
  }
  const none = spawnSync(process.execPath, [join(dir, "_npx/p/bin/worst-harness.mjs"), "--help"], { encoding: "utf8", env: { PATH: join(dir, "mine") } }); assert.match(none.stdout, /Usage: npx the-name \[options\]/);
});
