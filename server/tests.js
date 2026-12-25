// Is a command a run of tests, and have the files changed since it ended? Both answers may light or dim a lamp, so neither is a guess: what is not sure counts as "no test" and as "changed".
import { readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { kindOf } from "../src/core.js";
import { run } from "./find.js";

// A test command, and nothing behind it whose result would be taken for that of the tests
const TEST = /^(?:\S+=\S+ +)*(?:npx |bunx |pnpm exec |yarn |uv run |poetry run |python3? -m |bundle exec )?(?:(?:npm|pnpm|yarn|bun|deno)(?: run)? (?:test|t)\b|(?:vitest|jest|mocha|ava|pytest|tox|rspec|phpunit|ctest|playwright test|node --test|cargo (?:test|nextest)|go test|dotnet test|swift test|mix test|make (?:test|check)|(?:\.\/)?(?:mvnw?|gradlew?)(?: \S+)* test)\b)/;
const SCRIPT = /^(?:\S+=\S+ +)*(?:(?:npm|pnpm|yarn|bun)(?: +(?:-s|--silent))? +run|pnpm|yarn) +(?:(?:-s|--silent) +)?([\w:.@/-]+)/;
/** scripts: names of scripts in package.json that count as well, or a function that gives them */
export const isTest = (command, scripts = []) => {
  const parts = String(command).trim().split(/\s*&&\s*/), last = parts.at(-1).replace(/\s*(?:2>&1|&?>+\s*[^\s|;&]+)/g, "").trim();
  if (/[|;&\n]/.test(last) || !parts.slice(0, -1).every((p) => /^(cd|export|source|\.) [^|;&\n]*$/.test(p))) return false;
  if (TEST.test(last)) return true; const name = SCRIPT.exec(last)?.[1]; return !!name && (typeof scripts === "function" ? scripts() : scripts).includes(name);
};
/** The scripts of this folder that have "test" in their name */
export const testScripts = (cwd) => { try { return Object.keys(JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")).scripts ?? {}).filter((n) => /test/i.test(n)); } catch { return []; } };

/** An event as the pages get it: a command that runs tests says so */
export const marked = (e, cwd) => { const command = e.type === "spell.start" ? e.name : e.type === "tool" && kindOf(e.name) === "run" ? e.detail : null; return command && isTest(command, () => testScripts(cwd)) ? { ...e, test: true } : e; };

const git = (cwd, ...args) => run("git", ["--no-optional-locks", ...args], { cwd, timeout: 5000, maxBuffer: 8 * 1024 * 1024 }).then((r) => r.stdout);
const timeOf = (root, path) => stat(join(root, path)).then((s) => s.mtimeMs, () => null);
/** How the files of this folder are now: what differs from the last commit, and since when. null: git cannot say it */
export async function filesNow(cwd) {
  try {
    const at = Date.now(), [root, head, status] = await Promise.all([git(cwd, "rev-parse", "--show-toplevel"), git(cwd, "rev-parse", "--verify", "-q", "HEAD").catch(() => ""), git(cwd, "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all")]);
    const names = status.split("\0").filter(Boolean).map((l) => l.slice(3)); if (names.length > 3000) return null;
    return { at, root: root.trim(), head: head.trim(), files: new Map(await Promise.all(names.map(async (n) => [n, await timeOf(root.trim(), n)]))) };
  } catch { return null; }
}
/** Has any file changed between two looks? A commit alone changes none. */
export async function changedSince(was, now) {
  if (!was || !now || was.root !== now.root) return true;
  try {
    const names = new Set([...was.files.keys(), ...now.files.keys()]);
    if (was.head !== now.head) { if (!was.head || !now.head) return true; for (const n of (await git(now.root, "diff", "--name-only", "--no-renames", "-z", was.head, now.head)).split("\0")) if (n) names.add(n); }
    for (const n of names) { const t = now.files.has(n) ? now.files.get(n) : await timeOf(now.root, n); if (was.files.has(n) ? t !== was.files.get(n) : t === null || t > was.at) return true; }
    return false;
  } catch { return true; }
}
