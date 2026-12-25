// For tests that start the launcher: an environment in which it can find nothing but pretend programs, and never the agent or the browser of the person whose computer this is.
// The launcher drops what npm puts in front of PATH, and `npm test` does put something there. So the PATH given here is a new one, and what npm says about itself is left out.
import assert from "node:assert/strict"; import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs"; import { join, sep } from "node:path"; import { find } from "../server/find.js"; import { guardPath } from "../server/path.js";
export const NAMES = ["claude", "codex", "fx", "open", "xdg-open"];
/** dir: a folder of the test. Programs that are not there yet do nothing. */
export const alone = (dir, more = {}) => {
  const own = join(dir, "programs"), home = join(dir, "home"); mkdirSync(own, { recursive: true }); mkdirSync(home, { recursive: true });
  for (const n of NAMES) { const f = join(own, n); if (!existsSync(f)) writeFileSync(f, "#!/bin/sh\nexit 0\n"); chmodSync(f, 0o755); }
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(npm_|OUT$|PATH$|HOME$|CLAUDE|CODEX|FX_|AI_GATEWAY|ANTHROPIC|OPENAI)/i.test(k))), PATH: `${own}:/usr/bin:/bin`, HOME: home, ...more };
  // The same steps as in the launcher, on a copy: only when each name leads into our folder may anything be started.
  const seen = { ...env }, kept = Symbol.for("night-shift.path"), was = globalThis[kept]; try { guardPath({ env: seen, cwd: dir }); } finally { if (was === undefined) delete globalThis[kept]; else globalThis[kept] = was; }
  for (const n of NAMES) assert.ok(find(n, { env: seen, home, cwd: dir })?.startsWith(own + sep), `${n} would not be the pretend one: nothing is started`);
  return env;
};
