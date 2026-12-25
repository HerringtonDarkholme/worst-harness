// Makes the package file and tries it out as a stranger has it. Nothing is published, and nothing in this folder changes.
//   node art/npm/release.mjs --to release-x             a new folder: the .tgz, and report.txt with the sizes and what was tried
//     --without blocks,season     leaves these worlds out of this one package. For good: "worlds" in package.json
//     --public                    without "private": true, so that npm takes the file. Only after the yes to the release
//     --browser "command"         also opens every world of the installed package in Chrome (test/release-worlds.mjs). The command, when there is one, is put in front of it: a queue, for example
//     --no-try                    only makes the file
// It copies the project, builds the page there, packs, and installs the file with an empty home and an empty cache. npm fetches what package.json names, nothing else goes out.
import { spawn, spawnSync } from "node:child_process"; import { constants, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { join, relative, resolve } from "node:path"; import { fileURLToPath } from "node:url"; import { parseArgs } from "node:util";
const { values: o } = parseArgs({ options: { to: { type: "string" }, without: { type: "string" }, public: { type: "boolean" }, browser: { type: "string" }, "no-try": { type: "boolean" } } }), project = fileURLToPath(new URL("../../", import.meta.url));
let made = ""; const stop = (text) => { if (made) rmSync(made, { recursive: true, force: true }); console.error(text); process.exit(1); }; if (!o.to) stop("--to: a new folder for the package.");
const to = resolve(o.to), source = join(to, "source"), lines = [], say = (text) => { console.log(text); lines.push(text); }; if (existsSync(to) && readdirSync(to).length) stop(`${to} is not empty.`); if (!/^(\.\.|release-)/.test(relative(project, to))) stop("--to must lie outside the project.");
mkdirSync(source, { recursive: true }); made = source;
const npm = (args, cwd) => { const r = spawnSync("npm", args, { cwd, encoding: "utf8", shell: process.platform === "win32", maxBuffer: 1e8 }); if (r.status !== 0) stop(`npm ${args[0]} failed.\n${r.stdout}\n${r.stderr}`); return r.stdout; };
// ---- the copy. Only what the build reads, so that nothing else can get into the file
for (const f of ["bin", "server", "src", "assets", "art", "build.mjs", "package.json", "CREDITS.md", "LICENSE"]) cpSync(join(project, f), join(source, f), { recursive: true, mode: constants.COPYFILE_FICLONE });
// ---- the rare Chinese and Japanese letters stay out (art/fonts/split.py): 5.7 MB for letters that hardly anybody types. A face of the system draws them then
const season = join(source, "assets/fonts/season"), rare = readdirSync(season).filter((f) => /-rare-/.test(f)), faces = join(source, "src/engine/fonts.js"), ON = "const RARE = true,"; if (rare.length) { const t = readFileSync(faces, "utf8"); if (!t.includes(ON)) stop(`src/engine/fonts.js: "${ON}" is not there any more.`); writeFileSync(faces, t.replace(ON, "const RARE = false,")); for (const f of rare) rmSync(join(season, f)); }
for (const f of ["esbuild", "@esbuild", "@fontsource", "three"]) cpSync(join(project, "node_modules", f), join(source, "node_modules", f), { recursive: true, mode: constants.COPYFILE_FICLONE });
const about = JSON.parse(readFileSync(join(source, "package.json"), "utf8")), out = (o.without ?? "").split(",").filter(Boolean), odd = out.filter((w) => !about.worlds.includes(w)); if (odd.length) stop(`--without: ${odd.join(", ")} is none of ${about.worlds.join(", ")}.`);
about.worlds = about.worlds.filter((w) => !out.includes(w)); if (o.public) delete about.private; writeFileSync(join(source, "package.json"), `${JSON.stringify(about, null, 2)}\n`);
const drafts = [...readFileSync(join(source, "src/next.js"), "utf8").matchAll(/word: "(\w+)".*draft: true/g)].map(([, w]) => w).filter((w) => about.worlds.includes(w));
const old = Object.entries(about.devDependencies).concat(Object.entries(about.dependencies)).map(([n]) => n).filter((n) => { const lock = JSON.parse(readFileSync(join(project, "package-lock.json"), "utf8")).packages[`node_modules/${n}`]?.version, here = existsSync(join(project, "node_modules", n, "package.json")) && JSON.parse(readFileSync(join(project, "node_modules", n, "package.json"), "utf8")).version; return lock !== here; }); if (old.length) stop(`node_modules is not what package-lock.json says (${old.join(", ")}). Run npm ci first.`);
// ---- the file
npm(["pack", "--pack-destination", to, "--loglevel=error"], source); const file = join(to, readdirSync(to).find((f) => f.endsWith(".tgz"))), list = JSON.parse(readFileSync(join(source, "page/files.json"), "utf8")), WORDS = { cockpit: "car" }, mb = (n) => (n / 1e6).toFixed(2);
say(`${file.slice(to.length + 1)}: ${mb(readFileSync(file).length)} MB, version ${about.version}, worlds: ${about.worlds.join(", ")}${out.length ? ` (without ${out.join(", ")})` : ""}`);
say(about.private ? "Marked as private: npm refuses to publish this file." : "NOT marked as private: npm would publish this file."); if (drafts.length) say(`Still marked as drafts in src/next.js, so they never come by chance: ${drafts.join(", ")}`);
// ---- sizes. A file that several worlds use is counted in each of them
say(`\nStart: ${Math.round((list.start.reduce((n, [, b]) => n + b, 0) + readFileSync(join(source, "page/index.html")).length) / 1000)} KB, for every world\n\n| World | MB before the first picture | MB later | MB that only it uses |\n|---|---|---|---|`);
const count = new Map(); for (const all of Object.values(list.themes)) for (const [url] of all) count.set(url, (count.get(url) ?? 0) + 1); const sum = (all) => mb(all.reduce((n, [, b]) => n + b, 0));
for (const [name, all] of Object.entries(list.themes).sort(([a], [b]) => about.worlds.indexOf(WORDS[a] ?? a) - about.worlds.indexOf(WORDS[b] ?? b))) say(`| ${WORDS[name] ?? name} | ${sum(all.filter(([, , when]) => !when || (when !== "later" && when.startsWith("(max"))))} | ${sum(all.filter(([, , when]) => when === "later"))} | ${sum(all.filter(([url]) => count.get(url) === 1))} |`);
say(""); writeFileSync(join(to, "report.txt"), lines.join("\n")); rmSync(source, { recursive: true, force: true });
// ---- as a stranger has it
if (!o["no-try"]) { // what it says is shown while it runs, and stands in the report afterwards
  const c = spawn(process.execPath, [fileURLToPath(new URL("../../test/release-package.mjs", import.meta.url)), file, ...(o.browser === undefined ? [] : ["--browser", o.browser])], { stdio: ["ignore", "pipe", "inherit"] }); let out = ""; c.stdout.setEncoding("utf8").on("data", (d) => { out += d; process.stdout.write(d); }); const code = await new Promise((r) => c.on("close", r)); writeFileSync(join(to, "report.txt"), [...lines, out].join("\n")); process.exit(code ?? 1);
}
