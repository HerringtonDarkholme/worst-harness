// Finds files of the launch folder by name, for "@" in the prompt.
import { opendir, realpath } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { run } from "./stage.js";

const MOST = 8, WALK = 5000, DEEP = 8, FRESH = 5000;

// Lower is better; null means no match.
const score = (path, q) => {
  if (!q) return path.split("/").length * 100 + path.length;
  const p = path.toLowerCase(), name = p.slice(p.lastIndexOf("/") + 1), short = path.length / 1000;
  if (name === q || p === q) return short;
  if (name.startsWith(q)) return 1 + short;
  if (p.startsWith(q)) return 2 + short;
  if (name.includes(q)) return 3 + short;
  if (p.includes(q)) return 4 + short;
  // All letters in order, the closer together the better.
  let at = -1, gaps = 0;
  for (const c of q) { const next = p.indexOf(c, at + 1); if (next < 0) return null; if (at >= 0) gaps += next - at - 1; at = next; }
  return 5 + gaps + short;
};

export function createFiles(cwd) {
  let paths = null, readAt = 0;
  const walk = async () => {
    const found = [], next = [[cwd, 0]];
    while (next.length && found.length < WALK) {
      const [dir, depth] = next.shift();
      try {
        for await (const e of await opendir(dir)) {
          if (found.length >= WALK) break;
          if (e.isDirectory() ? !e.name.startsWith(".") && e.name !== "node_modules" && depth < DEEP : false) next.push([join(dir, e.name), depth + 1]);
          else if (e.isFile()) found.push(relative(cwd, join(dir, e.name)).split(sep).join("/"));
        }
      } catch { /* a folder we may not read */ }
    }
    return found;
  };
  const read = () => {
    if (paths && Date.now() - readAt < FRESH) return paths;
    readAt = Date.now();
    return (paths = run("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd, maxBuffer: 64 * 1024 * 1024 }).then((r) => [...new Set(r.stdout.split("\0").filter(Boolean))], walk));
  };
  return async (query) => {
    const q = String(query ?? "").slice(0, 200).toLowerCase().trim(), root = await realpath(cwd), list = [];
    const ranked = (await read()).map((path) => [score(path, q), path]).filter(([n]) => n !== null).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
    for (const [, path] of ranked.slice(0, 200)) {
      // Leaves out deleted files, and links that lead out of the folder.
      try { if ((await realpath(join(cwd, path))).startsWith(root + sep)) list.push(path); } catch { continue; }
      if (list.length === MOST) break;
    }
    return list;
  };
}
