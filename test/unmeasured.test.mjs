// "Nothing is measured" stands in the README that npm shows (art/npm/README.md). The website counts its visits (website/visits.js), the package never does: looked for in the finished page of the package, made as npm makes it, and in all else that goes with it.   node --test test/unmeasured.test.mjs
import assert from "node:assert/strict"; import { test } from "node:test"; import { execFile } from "node:child_process"; import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"; import { tmpdir } from "node:os"; import { basename, join, resolve } from "node:path"; import { fileURLToPath } from "node:url"; import { promisify } from "node:util";
const TOP = fileURLToPath(new URL("..", import.meta.url)), about = JSON.parse(await readFile(join(TOP, "package.json"), "utf8")), COUNTER = /_vercel|vercel\/analytics|vercel-insights|cloudflareinsights|cf-?beacon|cdn-cgi|visits\.js|VISITS_TOKEN/, TEXT = /\.(m?js|html|css|json|txt|md)$|LICENSE$/;
const under = async (at) => (await readdir(at, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
const clean = async (files) => { const bad = []; for (const f of files) if (COUNTER.test(basename(f)) || (TEXT.test(f) ? COUNTER : /_vercel\/|cloudflareinsights/).test(await readFile(f, "latin1"))) bad.push(f); return bad; };
test("the finished page of the package has no counter in it", async () => {
  const out = await mkdtemp(join(tmpdir(), "page-")); try {
    assert.match(about.scripts.prepack, /node build\.mjs --split --out page/); await promisify(execFile)(process.execPath, ["build.mjs", "--split", "--out", out], { cwd: TOP, env: { ...process.env, VISITS: "0123456789abcdef0123456789abcdef" }, maxBuffer: 1e8 }); // not even when somebody asks for it
    const files = await under(out); assert.ok(files.length > 100, `${files.length} files`); assert.deepEqual(await clean(files), []);
  } finally { await rm(out, { recursive: true, force: true }); }
});
test("nor has anything else that npm takes, and the website is not among it", async () => {
  assert.ok(!about.files.some((f) => /website|^\.?\/?\*?$/.test(f))); const files = []; for (const f of about.files.filter((f) => f !== "page")) files.push(...(/\.\w+$|^LICENSE$/.test(f) ? [resolve(TOP, f)] : await under(resolve(TOP, f)))); assert.deepEqual(await clean([...files, ...await under(join(TOP, "src"))]), []);
  assert.match(await readFile(join(TOP, "art/npm/README.md"), "utf8"), /Nothing is measured/);
});
