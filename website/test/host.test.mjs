// What the file host is told, and the server that does the same here.   node --test website/test/host.test.mjs
import assert from "node:assert/strict"; import { test } from "node:test"; import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { host, headersOf } from "../host.mjs"; import { parts, whole } from "../smaller.mjs";
const config = host(["a/", "c/", "fonts/", "loops/", "index.html", "outer.js", "vercel.json"]), cache = (path) => headersOf(config, path)["cache-control"];
test("only what has a hash in its name is kept for ever", () => {
  for (const p of ["/a/x-1.webp", "/c/x-1.js"]) assert.match(cache(p), /immutable/, p); for (const p of ["/", "/index.html", "/outer.js", "/fonts/season/zen.woff2", "/loops/phone.mp4"]) assert.match(cache(p), /max-age=0, must-revalidate/, p); assert.equal(cache("/outerXjs"), undefined);
});
test("no header is given twice to one address, and nothing is built there", () => {
  for (const p of ["/", "/a/x", "/c/x", "/fonts/x", "/outer.js", "/nothing"]) { const all = config.headers.filter(({ source }) => new RegExp(`^${source}$`).test(p)).flatMap(({ headers }) => headers.map((h) => h.key)); assert.equal(new Set(all).size, all.length, p); assert.ok(all.includes("Content-Security-Policy"), p); }
  assert.equal(config.framework, null); assert.equal(config.buildCommand, ""); assert.equal(config.installCommand, "");
});
test("the server here: headers, not found, not changed, never a part", async () => {
  const at = await mkdtemp(join(tmpdir(), "page-")); try {
    await mkdir(join(at, "a")); await writeFile(join(at, "index.html"), "<p>home"); await writeFile(join(at, "404.html"), "<p>nothing"); await writeFile(join(at, "a/x-1.ogg"), Buffer.alloc(500, 7)); await writeFile(join(at, "vercel.json"), JSON.stringify(config));
    process.env.TO = at; const { serve } = await import("../serve.mjs"), s = await serve(), get = (p, h) => fetch(`http://127.0.0.1:${s.address().port}${p}`, { headers: h });
    const home = await get("/"); assert.equal(await home.text(), "<p>home"); assert.match(home.headers.get("content-security-policy"), /worker-src 'self' blob:/); const again = await get("/", { "if-none-match": home.headers.get("etag") }); assert.equal(again.status, 304); assert.equal(await again.text(), "");
    const some = await get("/a/x-1.ogg", { range: "bytes=0-9" }); assert.equal(some.status, 200); assert.equal((await some.arrayBuffer()).byteLength, 500); const none = await get("/a/gone.webp"); assert.equal(none.status, 404); assert.equal(await none.text(), "<p>nothing"); assert.equal((await get("/%2e%2e/%2e%2e/etc/hosts")).status >= 400, true); s.close(); s.closeAllConnections();
  } finally { await rm(at, { recursive: true, force: true }); }
});
test("a picture that is packed again keeps its outline, bit for bit", () => { const l = [["VP8X", Buffer.from([1, 2, 3])], ["ALPH", Buffer.from([9, 8, 7, 6, 5])], ["VP8 ", Buffer.from([4, 4])]]; assert.deepEqual(parts(whole(l)).map(([n, d]) => [n, [...d]]), l.map(([n, d]) => [n, [...d]])); });
