#!/usr/bin/env node
// Starts the skin for the folder it is run from: node bin/night-shift.mjs [--theme car|abyss|season|tower|tree|kitchen|town|pixel|encore|blocks] [--agent claude|codex] [--model name] [--port number] [--no-open]
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const project = resolve(import.meta.dirname, ".."), root = resolve(project, process.env.OUT ?? "dist"), page = join(root, "index.html");
const fail = (text) => { console.error(text); process.exit(1); };
let options;
try {
  options = parseArgs({ options: { theme: { type: "string", default: "car" }, agent: { type: "string", default: "claude" }, model: { type: "string" }, language: { type: "string" }, "append-system-prompt": { type: "string" }, "plain-voice": { type: "boolean" }, port: { type: "string", default: "0" }, "no-build": { type: "boolean" }, "no-open": { type: "boolean" }, help: { type: "boolean", short: "h" } } }).values;
} catch (error) { fail(error.message); }
if (options.help) { console.log("Usage: night-shift [--theme car|abyss|season|tower|tree|kitchen|town|pixel|encore|blocks] [--agent claude|codex] [--model name] [--port number] [--no-open] [--no-build]\n  [--language name]                the agent answers in this language, e.g. japanese\n  [--append-system-prompt text]    added to the agent's own system prompt in every session it starts\n  [--plain-voice]                  the agent talks as usual, not in the voice of the theme\nDrives Claude Code or Codex in the current folder from a skin in your browser.\nIn the page, /theme or Option+N goes to another theme and keeps everything."); process.exit(0); }
if (!["car", "abyss", "season", "tower", "tree", "kitchen", "town", "pixel", "encore", "blocks"].includes(options.theme)) fail("--theme must be car, abyss, season, tower, tree, kitchen, town, pixel, encore or blocks.");
if (!["claude", "codex"].includes(options.agent)) fail("--agent must be claude or codex.");
if (!/^\d{1,5}$/.test(options.port) || Number(options.port) > 65535) fail("--port must be a number from 0 to 65535.");

// An installed package brings its page along. In a checkout, build it when the source is newer.
const src = join(project, "src");
if (!options["no-build"] && existsSync(src) && existsSync(join(project, "node_modules/esbuild"))) {
  const newest = Math.max(...[src, join(project, "assets")].filter(existsSync).flatMap((dir) => readdirSync(dir, { recursive: true }).map((f) => statSync(join(dir, f)).mtimeMs)));
  if (!existsSync(page) || statSync(page).mtimeMs < newest) {
    const built = spawnSync(process.execPath, ["build.mjs"], { cwd: project, stdio: "inherit", env: { ...process.env, OUT: root } });
    if (built.status !== 0) {
      if (!existsSync(page)) fail("The page could not be built.");
      console.error("The page could not be built from the current source, so the last good one is used.");
    }
  }
}
if (!existsSync(page)) fail(`There is no page at ${page}. Run npm install and npm run build in ${project}.`);

const names = { car: ["Night shift", ""], abyss: ["Abyss", "#abyss"], season: ["Season One", "#season"], tower: ["The Tower", "#tower"], tree: ["The Tree", "#tree"], kitchen: ["The Kitchen", "#kitchen"], town: ["Tiny Town", "#town"], pixel: ["Pixel Quest", "#pixel"], encore: ["Encore", "#encore"], blocks: ["Falling Blocks", "#blocks"] }, [title, hash] = names[options.theme];
// An installed page has the server that was installed with it, so that work on the source does not reach it.
const installed = join(root, "server", "index.js");
const { start } = await import(options["no-build"] && existsSync(installed) ? pathToFileURL(installed) : "../server/index.js");
let app, stopping = false;
const stop = () => { if (stopping) process.exit(1); stopping = true; app?.close(); setTimeout(() => process.exit(0), 500); };
try { app = await start({ cwd: process.cwd(), root, port: Number(options.port), agent: options.agent, model: options.model, language: options.language?.trim() || undefined, addition: options["append-system-prompt"]?.trim() || undefined, theme: options["plain-voice"] ? undefined : options.theme, onExit: stop }); } catch (error) { fail(`Could not start: ${error.message}`); }
const url = app.url + hash;
console.log(`${title} is on for ${process.cwd()}\n\n  ${url}\n\nKeep this link private: whoever opens it on this computer can drive the agent. Ctrl+C stops it.`);
if (!options["no-open"]) {
  const [command, ...args] = { darwin: ["open"], win32: ["cmd", "/c", "start", ""] }[process.platform] ?? ["xdg-open"];
  // Others on this computer can read the arguments of a program. So it is given a file that only this person can open, and the file leads on to an address that works once.
  // The file is gone after that, or after a minute.
  const folder = mkdtempSync(join(tmpdir(), "night-shift-")), file = join(folder, "open.html"), forget = () => { try { rmSync(folder, { recursive: true, force: true }); } catch { /* already gone */ } };
  const target = JSON.stringify((app.once ? app.once(forget) : app.url) + hash); // a server installed earlier has no once() yet
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>night-shift</title><script>location.replace(${target})</script><noscript>The page needs JavaScript.</noscript>\n`, { mode: 0o600 });
  setTimeout(forget, 60_000).unref(); process.on("exit", forget);
  spawn(command, [...args, file], { stdio: "ignore", detached: true }).on("error", forget).unref();
}
process.on("SIGINT", stop); process.on("SIGTERM", stop); process.on("SIGHUP", stop);
