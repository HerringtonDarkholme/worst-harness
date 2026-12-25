// Anthropic's Claude Agent SDK, the part between this server and the `claude` of the person. As a dependency npm would bring a whole Claude Code along with it, 161 MB, although the person has one.
// So it is none: the first start with Claude fetches this one package from npm (3 MB with npm's list of its versions), and it stays in the cache folder of this computer. In a checkout the one in node_modules is taken.
//   const { query } = await load({ say })     say(text): told when it has to be fetched. An error has a sentence for the person in its message
// npm itself fetches it, so the registry, proxy and sign-in are those that the person has set up. What comes is only used when its sha512 is the one here, and the file is checked again at every start.
import { execFile } from "node:child_process"; import { createHash } from "node:crypto"; import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises"; import { createRequire } from "node:module"; import { homedir, tmpdir } from "node:os"; import { basename, dirname, join, posix, win32 } from "node:path"; import { pathToFileURL } from "node:url"; import { gunzipSync } from "node:zlib";
import { find, started } from "./find.js";

/** A new version: the same one in package.json, `integrity` from package-lock.json, `file` is the sha512 of its sdk.mjs (test/sdk.test.mjs says when one of them is wrong). */
export const SDK = {
  name: "@anthropic-ai/claude-agent-sdk", version: "0.3.356", integrity: "sha512-bklWFtQNAgtB0ugbsD26PPWIdPSSZ/MErVbVgeQFtErEfYbBE9rl5U/Y0+9iCcBqPn7jDSUgQexOOsnXMbGa9Q==",
  file: "sha512-nZ6wivTikVH+SUoPHK+H05/tvqPnA0ZV+xqPQAr0RAbj3hxgAVduBMXR4ECIswGpTi77sNqsG+zCEKnuO5OV/w==",
};
const sum = (data) => `sha512-${createHash("sha512").update(data).digest("base64")}`, plain = (text, cause) => Object.assign(new Error(text, { cause }), { plain: true });
/** The folder for things that can be fetched again, as each system has it. */
export function placeOf({ env = process.env, platform = process.platform, home = homedir(), name = "worst-harness" } = {}) {
  if (platform === "win32") return win32.join(env.LOCALAPPDATA || win32.join(home, "AppData", "Local"), name, "Cache"); const own = env.XDG_CACHE_HOME; if (own && posix.isAbsolute(own)) return posix.join(own, name); return platform === "darwin" ? posix.join(home, "Library/Caches", name) : posix.join(home, ".cache", name);
}
/** One file of a package. null: it is not in there. */
export function pick(tar, name) {
  const text = (a, n) => tar.toString("utf8", a, a + n).split("\0")[0];
  for (let at = 0; at + 512 <= tar.length && tar[at]; ) { const size = parseInt(text(at + 124, 12), 8); if (!(size >= 0) || at + 512 + size > tar.length) break; if (text(at, 100) === `package/${name}` && /[0\0]/.test(String.fromCharCode(tar[at + 156]))) return tar.subarray(at + 512, at + 512 + size); at += 512 + Math.ceil(size / 512) * 512; } return null;
}
const WORDS = [[/ENOTCACHED|only-if-cached/, "npm is set to work offline"], [/ENOTFOUND|EAI_AGAIN|ECONN|ENETUNREACH|EHOSTUNREACH|ETIMEDOUT|ERR_SOCKET|FETCH_ERROR|network/, "npm has no connection"], [/EINTEGRITY/, "it was damaged on the way"], [/E404|ETARGET/, "the registry that npm uses does not have it"], [/E401|E403|ENEEDAUTH/, "the registry that npm uses asks for a sign-in"], [/ENOSPC/, "there is no room left on the disk"]];
/** npm pack, into an empty folder. npx says where its npm is; else it is looked for like every other program. */
const byNpm = (folder, env = process.env) => new Promise((ok, no) => {
  const own = basename(env.npm_execpath ?? "") === "npm-cli.js" ? env.npm_execpath : null, npm = own ? null : find("npm", { env }); if (!own && !npm) return no(plain("npm was not found"));
  const list = ["pack", `${SDK.name}@${SDK.version}`, "--ignore-scripts", "--loglevel=error", "--fetch-retries=1", "--fetch-retry-mintimeout=1000"], { file, shell } = own ? { file: process.execPath, shell: false } : started(npm);
  execFile(file, own ? [own, ...list] : list, { cwd: folder, env: { ...env, npm_config_update_notifier: "false" }, shell, timeout: 180_000, windowsHide: true, maxBuffer: 1e7 }, (error, _, says) => { if (!error) return ok(); no(plain(WORDS.find(([w]) => w.test(says))?.[1] ?? (error.killed ? "npm did not come to an end" : /^npm (?:error|ERR!) (?!code)(.*)$/m.exec(says)?.[1] ?? error.message.split("\n")[0]), error)); });
});

/** Fetches it into `dir`, checks it, and gives back where sdk.mjs lies. */
export async function get({ dir = placeOf(), say = () => {}, fetch = byNpm } = {}) {
  const mark = "claude-agent-sdk-", home = (d) => join(d, mark + SDK.version), good = async (d) => { try { return sum(await readFile(join(home(d), "sdk.mjs"))) === SDK.file; } catch { return false; } }; if (await good(dir)) return join(home(dir), "sdk.mjs");
  say(`Fetching Anthropic's Claude Agent SDK ${SDK.version}, 3 MB, from npm. Later starts have it here.`);
  try {
    try { await mkdir(dir, { recursive: true, mode: 0o700 }); await rm(await mkdtemp(join(dir, "part-")), { recursive: true }); } catch { dir = await mkdtemp(join(tmpdir(), "worst-harness-")); } // a computer that is locked down: for this run only, load() takes it away
    const part = await mkdtemp(join(dir, "part-")); try {
      await fetch(part); const name = (await readdir(part)).find((f) => f.endsWith(".tgz")), data = name && (await readFile(join(part, name))); if (!data || sum(data) !== SDK.integrity) throw plain("what npm brought is not what belongs to this version, so it was not used");
      const tar = gunzipSync(data, { maxOutputLength: 1e8 }), ready = join(part, "ready"); await mkdir(ready); for (const f of ["sdk.mjs", "LICENSE.md", "package.json"]) { const d = pick(tar, f); if (d) await writeFile(join(ready, f), d, { mode: 0o600 }); }
      for (let i = 0; ; i++) try { await rename(ready, home(dir)); break; } catch (error) { if (await good(dir)) break; if (i > 4) throw error; await rm(home(dir), { recursive: true, force: true }).catch(() => {}); await new Promise((r) => setTimeout(r, 100 * i)); } // another start was faster, or a damaged one lies there
    } finally { await rm(part, { recursive: true, force: true }).catch(() => {}); }
    if (!(await good(dir))) throw plain("it could not be kept on this computer"); for (const n of await readdir(dir)) if ((n.startsWith(mark) && join(dir, n) !== home(dir)) || (n.startsWith("part-") && Date.now() - (await stat(join(dir, n)).catch(() => ({ mtimeMs: Date.now() }))).mtimeMs > 864e5)) await rm(join(dir, n), { recursive: true, force: true }).catch(() => {}); // of earlier versions, and what a broken start left
    return join(home(dir), "sdk.mjs");
  } catch (error) { throw plain(`Anthropic's Claude Agent SDK could not be fetched: ${error.message}. It is needed for Claude Code, once. Start this again when there is a connection to npm.`, error); }
}
let loaded = null;
/** The SDK itself. */
export const load = (o) => (loaded ??= (async () => {
  try { const at = createRequire(import.meta.url).resolve(SDK.name); if (JSON.parse(await readFile(join(dirname(at), "package.json"), "utf8")).version === SDK.version) return await import("@anthropic-ai/claude-agent-sdk"); } catch { /* not a checkout */ }
  const file = await get(o); try { return await import(pathToFileURL(file).href); } finally { const own = dirname(dirname(file)); if (basename(own).startsWith("worst-harness-") && dirname(own) === tmpdir()) await rm(own, { recursive: true, force: true }).catch(() => {}); }
})().catch((error) => { loaded = null; throw error; }));
