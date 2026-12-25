// What a reader of the package is told, and a world that is left out: launcher and README. The page itself: art/npm/release.mjs --without.   node --test test/release.test.mjs
import assert from "node:assert/strict"; import { spawnSync } from "node:child_process"; import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test"; import { alone } from "./pretend.mjs"; import { SDK } from "../server/sdk.js";
const at = (f) => new URL(`../${f}`, import.meta.url), about = JSON.parse(readFileSync(at("package.json"), "utf8")), words = (text) => [...new Set(text.match(/(?<![\w-])--[a-z][a-z-]*/g))].sort();
/** The package with these worlds, as npm unpacks it, with a page that is not one. */
const packed = (worlds, does) => {
  const dir = mkdtempSync(join(tmpdir(), "worst-harness-test-")), env = alone(dir), run = (file, ...args) => spawnSync(process.execPath, [join(dir, file), ...args], { cwd: dir, env, encoding: "utf8", timeout: 20_000 });
  try { for (const f of ["bin", "server", "art/npm", "CREDITS.md"]) cpSync(at(f), join(dir, f), { recursive: true }); mkdirSync(join(dir, "page")); writeFileSync(join(dir, "page/index.html"), "page"); writeFileSync(join(dir, "package.json"), JSON.stringify({ ...about, worlds })); does({ dir, run, launch: (...args) => run("bin/worst-harness.mjs", ...args) }); } finally { rmSync(dir, { recursive: true, force: true }); }
};
test("the README and --help name the same options, and the README has no old words", () => packed(about.worlds, ({ dir, run, launch }) => {
  assert.equal(run("art/npm/readme.mjs").status, 0); const readme = readFileSync(join(dir, "README.md"), "utf8"), help = launch("--help").stdout;
  assert.deepEqual(words(readme), words(help).filter((w) => !["--add-dir", "--mcp-config"].includes(w) || readme.includes(w)));
  for (const w of about.worlds) assert.ok(readme.includes(`| \`${w}\` |`), w); assert.doesNotMatch(readme, /coming soon|agent-worlds|agent-skin(?!\/art\/npm\/picture)|night-shift|%\w+%/i); assert.match(readme, /Windows and Linux/);
}));
test("a world that is left out is nowhere, and the film goes with Falling Blocks", () => packed(about.worlds.filter((w) => w !== "blocks"), ({ dir, run, launch }) => {
  assert.equal(run("art/npm/readme.mjs").status, 0); const list = readFileSync(join(dir, "README.md"), "utf8").split("## Credits")[0], help = launch("--help").stdout;
  for (const text of [list, help]) { assert.doesNotMatch(text, /`blocks`|falling|film/i); assert.match(text, /encore/); }
  assert.match(help, /pixel, encore\./); let r = launch("--theme", "blocks", "--demo", "--no-open"); assert.equal(r.status, 1); assert.equal(r.stderr.trim(), `--theme must be one of ${about.worlds.filter((w) => w !== "blocks").join(", ")}.`); r = launch("--film"); assert.equal(r.status, 1); assert.match(r.stderr, /shows no films/);
}));
test("nobody names a world: the help says that it is a random one, and no world is written down as the first", () => packed(about.worlds, ({ launch }) => { assert.match(launch("--help").stdout, /--theme name .*Without it: a random one/); assert.doesNotMatch(readFileSync(at("bin/worst-harness.mjs"), "utf8"), /default: Object\.keys\(THEMES\)/); }));
test("without the first one the next one starts", () => packed(["abyss", "town"], ({ launch }) => { assert.match(launch("--help").stdout, /--theme name +abyss, town\./); assert.match(launch("--theme", "car").stderr, /one of abyss, town/); }));
test("the package has a licence, and the version of the SDK is the one that was tested", () => { assert.match(readFileSync(at("LICENSE"), "utf8"), /MIT License/); assert.ok(about.files.includes("LICENSE") && about.license); assert.deepEqual(Object.keys(about.dependencies), ["ws"], "the SDK would bring a whole Claude Code along: server/sdk.js"); assert.equal(about.devDependencies["@anthropic-ai/claude-agent-sdk"], SDK.version); });
