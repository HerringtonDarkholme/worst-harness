// Which coding agents are on this computer, and whether they say that somebody is signed in. Only their own programs are asked, with their own commands for that.
// No file of theirs is opened here, and nothing that they answer beyond yes or no goes any further.
import { execFile, spawn } from "node:child_process";
import { accessSync, constants, statSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { posix, win32 } from "node:path";
import { promisify } from "node:util";
import { folders, system32, theirs } from "./path.js";

const execute = promisify(execFile);

export const AGENTS = {
  claude: { label: "Claude Code", status: ["auth", "status", "--json"], signin: "Run `claude` once and sign in there", install: "https://claude.com/claude-code" },
  codex: { label: "Codex", status: ["login", "status"], signin: "Run `codex login`", install: "https://developers.openai.com/codex" },
};
// Where their installers put them. A program that was started from a menu, or in a new terminal, does not always have these in its PATH.
const PLACES = { win32: (home) => [win32.join(home, ".local", "bin"), win32.join(home, "AppData", "Roaming", "npm")], other: (home) => [posix.join(home, ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin", posix.join(home, ".npm-global/bin")] };
const runs = (path, windows) => { try { if (!statSync(path).isFile()) return false; if (!windows) accessSync(path, constants.X_OK); return true; } catch { return false; } };

/** The full path of a program, or null: no program is ever started by its name alone. On Windows an .exe comes before the .cmd that npm writes. */
export function find(name, { env = process.env, platform = process.platform, home = homedir(), cwd = process.cwd(), is = runs } = {}) {
  const windows = platform === "win32", p = windows ? win32 : posix, path = Object.entries(env).find(([k]) => (windows ? /^path$/i : /^PATH$/).test(k))?.[1] ?? "", ends = windows ? [".exe", ".cmd"] : [""];
  for (const dir of [...folders(path, { cwd, platform }), ...PLACES[windows ? "win32" : "other"](home)]) for (const end of ends) { const file = p.join(dir, name + end); if (is(file, windows)) return file; }
  return null;
}
/** Runs a program to its end, like execFile. */
export const run = async (name, args, options) => { const file = find(name); if (!file) throw Object.assign(new Error(`${name} was not found.`), { code: "ENOENT" }); return execute(file, args, { windowsHide: true, ...options }); };

/** What spawn needs for a program. Windows starts a .cmd only through its shell. The arguments of the callers are fixed words, never something that was typed. */
export const started = (file, platform = process.platform, env = process.env) => (platform === "win32" && /\.(cmd|bat)$/i.test(file) ? { file: `"${file}"`, shell: system32("cmd.exe", env) } : { file, shell: false });

/** The Claude Code that comes with the SDK, when npm fetched it for this computer. */
export const bundled = () => {
  try {
    const { resolve } = createRequire(createRequire(import.meta.url).resolve("@anthropic-ai/claude-agent-sdk"));
    const end = process.platform === "win32" ? "claude.exe" : "claude", name = `@anthropic-ai/claude-agent-sdk-${process.platform}-${process.arch}`;
    for (const path of [`${name}/${end}`, `${name}-musl/${end}`]) try { return resolve(path); } catch { /* try the next */ }
  } catch { /* no SDK here */ }
  return null;
};
/** The Claude Code that is used: the one that was made for this SDK, otherwise the person's own. The SDK cannot start a .cmd. */
export const claudeOf = (own = find("claude")) => bundled() ?? (own && !/\.(cmd|bat)$/i.test(own) ? own : null);

/** true or false as the program says, null when it does not say. It is asked in the home folder, where no project has a say in it. */
export const signedIn = (agent, path, ms = 6000) => new Promise((done) => {
  const { file, shell } = started(path), child = spawn(file, AGENTS[agent].status, { cwd: homedir(), env: theirs(), shell, stdio: ["ignore", "pipe", "ignore"], windowsHide: true }); let out = "";
  const late = setTimeout(() => { child.kill(); done(null); }, ms); child.on("error", () => { clearTimeout(late); done(null); });
  child.stdout.setEncoding("utf8").on("data", (d) => { if (out.length < 1e5) out += d; });
  child.on("close", (code) => { clearTimeout(late); if (agent === "codex") return done(code === 0 ? true : code === 1 ? false : null); try { const { loggedIn } = JSON.parse(out); done(typeof loggedIn === "boolean" ? loggedIn : null); } catch { done(null); } });
});
