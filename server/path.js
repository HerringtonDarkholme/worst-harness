// Where programs are looked for. npx puts node_modules/.bin of the current folder, and of every folder above it, first in PATH: a project could bring a `git` or a `claude` of its own,
// and it would be started without anybody asking for it. So there are two lists:
//   ours    for every program that this server starts by its name (server/find.js): without those folders, without the current folder, without entries that are not a full path
//   theirs  for the agent, its commands and what the person types behind "!": the PATH of the terminal as it was before npx put its folders in front. It is what the agent has when
//           it is started without the skin, so a project's own tools are found when the person has set that up (direnv and the like), and are not when they have not
import { realpathSync } from "node:fs";
import { posix, win32 } from "node:path";

const KEPT = Symbol.for("night-shift.path"); // the launcher and an installed server beside the page each have their own copy of this file
const keyOf = (env, windows) => (windows ? Object.keys(env).find((k) => /^path$/i.test(k)) ?? "Path" : "PATH");
const cut = (text, windows) => (windows ? (text.match(/(?:[^;"]|"[^"]*"?)+/g) ?? []).map((e) => e.replaceAll('"', "")) : text.split(":"));
const join = (list, windows) => list.map((e) => (windows && e.includes(";") ? `"${e}"` : e)).join(windows ? ";" : ":");
const isFull = (dir, windows) => (windows ? /^(?:[a-z]:[\\/]|\\\\[^\\/?.])/i : /^\//).test(dir); // on Windows "\tools" means whatever drive one is on
const real = (dir) => { try { return realpathSync.native(dir); } catch { return dir; } };

/** The folders of a PATH in which a program may be looked for by its name alone. */
export function folders(text = "", { cwd = process.cwd(), platform = process.platform, resolve = real } = {}) {
  const windows = platform === "win32", p = windows ? win32 : posix, plain = (d) => { const n = p.normalize(d), s = n.length > p.parse(n).root.length ? n.replace(/[\\/]+$/, "") : n; return platform === "linux" ? s : s.toLowerCase(); };
  const both = (d) => [...new Set([plain(d), plain(resolve(d))])], here = both(cwd), under = (a, b) => a === b || a.startsWith(b.endsWith(p.sep) ? b : b + p.sep);
  const project = (d) => { const end = `${p.sep}node_modules${p.sep}.bin`; if (!d.endsWith(end)) return false; const base = d.slice(0, -end.length) || p.sep; return both(/^[a-z]:$/.test(base) ? `${base}\\` : base).some((b) => here.some((h) => under(h, b) || under(b, h))); };
  return cut(text, windows).filter((dir) => isFull(dir, windows) && !both(dir).some((d) => here.includes(d) || project(d)));
}

/** The PATH before npx, pnpm dlx and others put their folders in front. npm and pnpm end them with one called node-gyp-bin. */
export function before(text = "", { platform = process.platform, runner = false } = {}) {
  const windows = platform === "win32", list = cut(text, windows), last = list.findLastIndex((d) => /[\\/]node-gyp-bin[\\/]?$/.test(d));
  if (last >= 0) return join(list.slice(last + 1), windows); if (!runner) return text;
  const first = list.findIndex((d) => !/[\\/]node_modules[\\/]\.bin[\\/]?$/.test(d)); return join(first < 0 ? [] : list.slice(first), windows);
}

/** The first thing that the launcher does. From then on process.env has our PATH. */
export function guardPath({ env = process.env, cwd = process.cwd(), platform = process.platform } = {}) {
  const windows = platform === "win32", key = keyOf(env, windows), text = env[key]; if (windows) env.NoDefaultCurrentDirectoryInExePath = "1"; // else Windows looks into the current folder before it looks into PATH. The agent keeps this: a program of the folder is then called .\name
  if (text === undefined) return; const own = before(text, { platform, runner: !!(env.npm_config_user_agent || env.npm_execpath) }); globalThis[KEPT] = own; env[key] = join(folders(own, { cwd, platform }), windows);
}
/** An environment for the agent and for the person's own commands. */
export const theirs = (env = process.env, platform = process.platform) => (globalThis[KEPT] === undefined ? { ...env } : { ...env, [keyOf(env, platform === "win32")]: globalThis[KEPT] });
/** A program of Windows itself. */
export const system32 = (name, env = process.env) => { const root = env.SystemRoot ?? env.SYSTEMROOT ?? env.windir ?? ""; return win32.join(isFull(root, true) ? root : "C:\\Windows", "System32", name); };
