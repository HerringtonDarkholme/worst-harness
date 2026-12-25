#!/usr/bin/env node
// Starts the skin for the folder it is run from. --help lists what it understands.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { handOn, namesOf, takeEnv, takeOpen } from "../server/pass.js";
import { guardPath, system32 } from "../server/path.js";

const fail = (text) => { console.error(text); process.exit(1); };
if (Number(process.versions.node.split(".")[0]) < 22) fail(`This needs Node.js 22 or newer. Here is ${process.versions.node}.`);
// In a checkout the page is made into dist/. An installed package brings its page along, in page/.
const project = resolve(dirname(fileURLToPath(import.meta.url)), ".."), source = existsSync(join(project, "src/index.html")), root = resolve(project, (source && process.env.OUT) || (source || !existsSync(join(project, "page")) ? "dist" : "page")), page = join(root, "index.html");
const about = (() => { try { return JSON.parse(readFileSync(join(project, "package.json"), "utf8")); } catch { return {}; } })(), NAME = about.name ?? "This skin", called = source ? "node bin/worst-harness.mjs" : about.name?.split("/").at(-1) ?? "worst-harness", again = /[\\/]_npx[\\/]/.test(project) || process.env.npm_command === "exec" ? `npx ${about.name}` : called; // how one starts it once more
const THEMES = { car: ["Night Shift", ""], abyss: ["Abyss", "#abyss"], season: ["Season One", "#season"], tower: ["The Tower", "#tower"], tree: ["The Tree", "#tree"], kitchen: ["The Kitchen", "#kitchen"], town: ["Tiny Town", "#town"], pixel: ["Pixel Quest", "#pixel"], encore: ["Encore", "#encore"], blocks: ["Falling Blocks", "#blocks"] };
for (const word of Object.keys(THEMES)) if (about.worlds && !about.worlds.includes(word)) delete THEMES[word]; // one that was left out of this package (build.mjs)
const FILMS = !!THEMES.blocks; // the only place that can show one
let options, named, open = null;
let words = process.argv.slice(2); const cutAt = words.indexOf("--"); let given = cutAt < 0 ? [] : words.splice(cutAt).slice(1); // after -- everything belongs to the agent, but which session is opened is for this program to do
try {
  { const mine = takeOpen(words), theirs = takeOpen(given); if (mine.open && theirs.open) throw new Error("--resume and --continue: one of them, once."); words = mine.rest; given = theirs.rest; open = mine.open ?? theirs.open; }
  ({ values: options, positionals: named } = parseArgs({ args: words, allowPositionals: true, options: { theme: { type: "string" }, agent: { type: "string" }, model: { type: "string" }, language: { type: "string" }, "append-system-prompt": { type: "string" }, "plain-voice": { type: "boolean" }, env: { type: "string", multiple: true }, "env-file": { type: "string", multiple: true }, port: { type: "string", default: "0" }, demo: { type: "boolean" }, film: { type: "boolean" }, "film-words": { type: "boolean" }, "no-build": { type: "boolean" }, "no-open": { type: "boolean" }, credits: { type: "boolean" }, version: { type: "boolean", short: "v" }, help: { type: "boolean", short: "h" } } }));
  if (options["film-words"]) options.film = true; if (named.length > (options.film ? 1 : 0)) throw new Error(`"${named.at(-1)}" is not understood here. --help lists the options.`);
  takeEnv(options.env, options["env-file"]);
} catch (error) { fail(error.message); }
guardPath(); // before any program is started: a project must not bring the ones that are started here
if (options.version) { console.log(about.version ?? "unknown"); process.exit(0); }
if (options.credits) { console.log(readFileSync(new URL("../CREDITS.md", import.meta.url), "utf8")); process.exit(0); }
if (options.help) {
  console.log(`${NAME} ${about.version ?? ""}
Usage: ${again} [options] [-- arguments for claude, codex or fx]
Shows Claude Code, Codex or fx at work in the current folder as a place in your browser. It uses the agent that is on this computer, with your own sign-in and settings.

  --theme name                   ${Object.keys(THEMES).join(", ")}. Without it: a random one. In the page, /theme or Option+N goes to another one and keeps everything
  --agent claude|codex|fx        without it: Claude Code when it is here, otherwise Codex, otherwise fx
  --continue, -c                 goes on with the last session of this folder
  --resume, -r [session]         goes on with an earlier one: its id, the beginning of it, or its title. Alone it lets you choose
  --fork-session                 with one of these two: in a copy, and the earlier one stays as it is
  --model name                   the model to start with
  --language name                the agent answers in this language, e.g. japanese
  --append-system-prompt text    added to the agent's own system prompt in every session it starts
  --plain-voice                  the agent talks as usual, not in the voice of the theme
  --env NAME=value               a variable for the agent and its commands, as often as needed. Those of this shell are there anyway
  --env-file path                the same from a file, one NAME=value in a line. Better for keys: others on this computer can read arguments
  -- arguments                   everything after it goes to claude (or codex app-server, or fx acp) as it is, in every session this starts:
                                 ${again} -- --add-dir ../other --mcp-config tools.json
  --demo                         shows it with a pretend session; no agent is needed or started
${FILMS ? `  --film [session]               plays a finished Claude Code session of this folder as a film of about 30 seconds, in Falling Blocks.
                                 Without a name the last one, else its id or its file. It is only read, and no message, answer,
                                 command, name or path is in the film
  --film-words                   the film also shows the beginning of your own messages, the names of files and the text of the goal.
                                 Look at it yourself before you show it to anybody
` : ""}  --port number                  a fixed port. Without it any free one
  --no-open                      only prints the address${source ? "\n  --no-build                     uses the page as it was built last" : ""}
  --credits                      whose work is in here
  --version, --help`); process.exit(0);
}
options.theme ??= Object.keys(THEMES)[Math.floor(Math.random() * Object.keys(THEMES).length)]; // nobody named one: a surprise
if (!Object.hasOwn(THEMES, options.theme)) fail(`--theme must be one of ${Object.keys(THEMES).join(", ")}.`);
if (options.agent !== undefined && !["claude", "codex", "fx"].includes(options.agent)) fail("--agent must be claude, codex or fx.");
if (!/^\d{1,5}$/.test(options.port) || Number(options.port) > 65535) fail("--port must be a number from 0 to 65535.");

// A page with its server beside it goes with that one, so that work on the source does not reach it.
const installed = join(root, "server", "index.js"), beside = options["no-build"] && existsSync(installed) ? join(root, "server") : join(project, "server");

// Which agent? Said here, before anything opens. An older server beside the page does not know how to look.
let agent = options.agent ?? "claude", signed = null;
if (!options.demo && !options.film && existsSync(join(beside, "find.js"))) {
  const { AGENTS, claudeOf, find, fits, LEAST, LEAST_FX, signedIn, versionOf } = await import(pathToFileURL(join(beside, "find.js"))), known = Object.keys(AGENTS), here = Object.fromEntries(known.map((a) => [a, a === "claude" ? claudeOf() : find(a)]));
  if (options.agent && !AGENTS[agent]) fail(`The server beside this page is an older one that does not know ${agent}. Build the page again, or leave --no-build out.`);
  if (!options.agent) agent = known.find((a) => here[a]) ?? "claude"; // in the order of AGENTS
  const others = known.filter((a) => a !== agent && here[a]);
  const how = (a) => `  ${AGENTS[a].label.padEnd(12)} ${AGENTS[a].command ?? AGENTS[a].install}${AGENTS[a].command ? `\n               ${AGENTS[a].install}` : ""}`, around = `To look around without an agent: ${again} --demo`, instead = others.map((a) => `${AGENTS[a].label} is here: ${again} --agent ${a}\n`).join("");
  if (!here[agent]) fail(instead ? `${AGENTS[agent].label} was not found on this computer. This is how it gets here:\n${how(agent)}\n${instead}${around}` : `No agent was found on this computer: neither Claude Code nor Codex nor fx. ${NAME} is only the place around them, so one of them has to be there and signed in:\n${known.map(how).join("\n")}\n${around}`);
  if (agent === "claude" && versionOf) {
    const version = await versionOf(here.claude), fit = fits(version); if (fit === "old") fail(`Claude Code ${version} is here, but this needs ${LEAST} or newer. Run \`claude update\`, then start this again.\n${instead}${around}`);
    console.log(`${version ? `Claude Code ${version}` : "Claude Code, which did not say its version"}: ${here.claude}`); if (fit === "new") console.log(`It is newer than what this was made for, and is used anyway. If something goes wrong: npx ${about.name}@latest`);
    try { await (await import(pathToFileURL(join(beside, "sdk.js")))).load({ say: console.log }); } catch (error) { fail(error.plain ? `${error.message}\n${instead}${around}` : `Anthropic's Claude Agent SDK could not be started: ${error.message}`); }
  }
  if (agent === "fx") {
    const version = await versionOf(here.fx), fit = fits(version, LEAST_FX); if (fit === "old") fail(`fx ${version} is here, but this needs ${LEAST_FX} or newer. Run \`fx upgrade\`, then start this again.\n${instead}${around}`);
    console.log(`${version ? `fx ${version}` : "fx, which did not say its version"}: ${here.fx}`);
  }
  const says = signedIn(agent, here[agent]);
  signed = says.then((yes) => (yes === false ? `${AGENTS[agent].label} says that nobody is signed in. ${AGENTS[agent].signin}, then start this again.${others.map((a) => ` ${AGENTS[a].label} is here too: ${again} --agent ${a}.`).join("")}` : null));
}

// What the person hands on. An older server beside the page would not know what to do with it.
if (open && (options.demo || options.film)) fail(`There are no earlier sessions in a ${options.demo ? "demo" : "film"}.${options.film ? " Name the one to show after --film." : ""}`);
if (given.length && (options.demo || options.film)) fail(`There is no agent in a ${options.demo ? "demo" : "film"} that arguments after -- could go to.`);
if ((given.length || open) && !existsSync(join(beside, "pass.js"))) fail("The server beside this page is an older one that hands nothing on. Build the page again, or leave --no-build out.");
let handed; try { handed = handOn(agent, given, { model: options.model, addition: options["append-system-prompt"]?.trim() || undefined, language: options.language?.trim() }); } catch (error) { fail(error.message); }

// In a checkout, build the page when the source is newer.
if (source && !options["no-build"] && existsSync(join(project, "node_modules/esbuild"))) {
  const newest = Math.max(...["src", "assets"].map((d) => join(project, d)).filter(existsSync).flatMap((dir) => readdirSync(dir, { recursive: true }).map((f) => statSync(join(dir, f)).mtimeMs)));
  if (!existsSync(page) || statSync(page).mtimeMs < newest) {
    const built = spawnSync(process.execPath, ["build.mjs"], { cwd: project, stdio: "inherit", env: { ...process.env, OUT: root } });
    if (built.status !== 0) {
      if (!existsSync(page)) fail("The page could not be built.");
      console.error("The page could not be built from the current source, so the last good one is used.");
    }
  }
}
if (!existsSync(page)) fail(source ? `There is no page at ${page}. Run npm install and npm run build in ${project}.` : "The page of this package is missing. Install it again.");

let film = null;
if (options.film) {
  if (!FILMS) fail("This version shows no films: the place where they play is not part of it.");
  if (options.demo || (options.agent && options.agent !== "claude")) fail(options.demo ? "Choose one: --demo or --film." : "The film reads sessions of Claude Code only.");
  if (!existsSync(join(beside, "film.js"))) fail("The server beside this page is an older one that knows no films. Build the page again, or leave --no-build out.");
  const { cut, FilmError, findSession, readSession } = await import(pathToFileURL(join(beside, "film.js")).href); options.theme = "blocks";
  try { const path = await findSession(named[0]), made = cut(await readSession(path), { words: options["film-words"] }); film = { ...made, card: { title: NAME, subtitle: about.subtitle ?? "", command: `npx ${about.name}` } }; console.log(`Read ${path}\n`); } catch (error) { fail(error instanceof FilmError ? error.message : `The session could not be read: ${error.message}`); }
}
const [title, hash] = film ? ["Falling Blocks", "#blocks-film"] : THEMES[options.theme], { start } = await import(pathToFileURL(join(beside, "index.js")));
let app, stopping = false;
if (open?.choose) open.choose = async (list) => { // like in the terminal of the agent: a list, and a number
  const no = (text) => { throw Object.assign(new Error(text), { plain: true }); }; if (!list.length) no("There is no earlier session in this folder.");
  const some = list.slice(0, 20), ago = (t) => { const m = Math.max(0, Date.now() - t) / 60_000; return m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  console.log(`Sessions in ${process.cwd()}\n\n${some.map((x, i) => `${String(i + 1).padStart(3)}  ${ago(x.at).padEnd(11)} ${x.id.slice(0, 8)}  ${x.title}`).join("\n")}\n`); if (!process.stdin.isTTY) no("Choose one: --resume and the first letters of its id.");
  const { createInterface } = await import("node:readline/promises"), line = createInterface({ input: process.stdin, output: process.stdout }); line.on("SIGINT", () => process.exit(130));
  try { for (;;) { const n = Number((await line.question("Which one? Number, or Enter for the first: ")).trim() || 1); if (Number.isInteger(n) && some[n - 1]) return some[n - 1]; } } finally { line.close(); }
};
const stop = () => { if (stopping) process.exit(1); stopping = true; app?.close(); setTimeout(() => process.exit(0), 500); };
try { app = await start({ cwd: process.cwd(), root, port: Number(options.port), agent, film, demo: options.demo, model: handed.model, language: options.language?.trim() || undefined, addition: handed.addition, args: handed.args, open, theme: options["plain-voice"] ? undefined : options.theme, onExit: stop }); } catch (error) { fail(error.code === "EADDRINUSE" ? `Port ${options.port} is in use. Choose another one, or leave --port out.` : error.plain ? error.message : `Could not start: ${error.message}`); }
process.on("SIGINT", stop); process.on("SIGTERM", stop); process.on("SIGHUP", stop);
const url = app.url + hash;
console.log(options.demo ? `${NAME}: ${title}, with a pretend session. No agent is running.\n\n  ${url}\n\nCtrl+C stops it.` : film ? `${NAME}: a film of ${Math.round(film.length)} seconds. Press Enter in the page to start it.${options["film-words"] ? " It shows your own words and names of files: look at it before you show it to anybody." : ""}\n\n  ${url}\n\nCtrl+C stops it.` : `${NAME}: ${title} is on for ${process.cwd()}${handed.args.length ? `\nHanded on to ${agent}: ${namesOf(handed.args).join(" ")}` : ""}\n\n  ${url}\n\nKeep this link private: whoever opens it on this computer can drive the agent. Ctrl+C stops it.`);
const warning = await signed; if (warning) console.error(`\n${warning}`);
if (!options["no-open"]) {
  const { find } = await import("../server/find.js"), [command, ...args] = process.platform === "win32" ? [system32("cmd.exe"), "/d", "/c", "start", ""] : [find(process.platform === "darwin" ? "open" : "xdg-open")];
  let forget = () => {}, given = url; // the address of a demo is no secret, so the browser gets it as it is
  if (!options.demo) {
    // Others on this computer can read the arguments of a program. So it is given a file that only this person can open, and the file leads on to an address that works once.
    // The file is gone after that, or after a minute.
    const folder = mkdtempSync(join(tmpdir(), `${NAME.replace(/\W+/g, "-")}-`)), file = join(folder, "open.html"); forget = () => { try { rmSync(folder, { recursive: true, force: true }); } catch { /* already gone */ } }; given = file;
    const target = JSON.stringify((app.once ? app.once(forget) : app.url) + hash); // a server installed earlier has no once() yet
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${NAME}</title><script>location.replace(${target})</script><noscript>The page needs JavaScript.</noscript>\n`, { mode: 0o600 });
    setTimeout(forget, 60_000).unref(); process.on("exit", forget);
  }
  const none = () => { forget(); console.error("No browser could be opened from here. Open the address above yourself."); };
  if (command) spawn(command, [...args, given], { stdio: "ignore", detached: true, windowsHide: true }).on("error", none).unref(); else none();
}
