// Who gets in: the token for everything, the cookie for the files only, a one-time address for the browser.   node --test test/web.test.mjs
import assert from "node:assert/strict"; import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"; import http from "node:http"; import { tmpdir } from "node:os"; import { join } from "node:path"; import test from "node:test"; import vm from "node:vm"; import { WebSocket } from "ws"; import { serve } from "../server/web.js";
const OLD = "<!doctype html><title>page</title>", NEW = `${OLD}<meta name="night-shift-token" content="stored">`;
const open = async (t, page) => {
  const root = mkdtempSync(join(tmpdir(), "night-shift-")), acts = []; writeFileSync(join(root, "index.html"), page); writeFileSync(join(root, "a.js"), "1");
  const web = await serve({ root, port: 0, onConnect: (send) => send([]), onAct: (name) => acts.push(name) }), at = new URL(web.url), origin = at.origin, token = at.searchParams.get("token"); t.after(() => { web.close(); rmSync(root, { recursive: true, force: true }); });
  const get = (path, headers = {}, method = "GET") => new Promise((done, fail) => http.request(origin + path, { method, headers }, (res) => { let text = ""; res.on("data", (d) => { text += d; }).on("end", () => done({ code: res.statusCode, headers: res.headers, text, cookie: res.headers["set-cookie"]?.[0].split(";")[0] })); }).on("error", fail).end());
  const socket = (path, headers = {}) => new Promise((done) => { const ws = new WebSocket(origin.replace("http", "ws") + path, { headers: { origin, ...headers } }); ws.on("open", () => { ws.close(); done("open"); }).on("error", () => done("refused")); });
  return { web, origin, token, get, socket, once: (hash = "") => (web.once() + hash).slice(origin.length) };
};
test("the cookie gets the files and nothing else", async (t) => {
  const { token, get, socket } = await open(t, OLD), { code, headers, cookie } = await get(`/?token=${token}`), value = cookie.split("=")[1];
  assert.equal(code, 200); assert.ok(!headers["set-cookie"][0].includes(token), "the token is not in the cookie"); assert.match(headers["set-cookie"][0], /HttpOnly; SameSite=Strict/);
  assert.equal((await get("/a.js", { cookie })).code, 200); assert.equal((await get("/a.js")).code, 403); assert.equal((await get("/", { cookie }, "POST")).code, 405);
  assert.equal(await socket(`/ws?token=${value}`), "refused", "what another program on this computer could try"); assert.equal(await socket(`/ws?token=${value}`, { cookie }), "refused"); assert.equal(await socket("/ws", { cookie }), "refused"); assert.equal((await get(`/a.js?token=${value}`)).code, 403);
  assert.equal(await socket(`/ws?token=${token}`), "open"); assert.equal(await socket(`/ws?token=${token}`, { origin: "http://127.0.0.1:3000" }), "refused"); assert.equal((await get(`/?token=${token}`, { host: "evil.example" })).code, 403);
});
test("an address that works once", async (t) => {
  const { token, get, once } = await open(t, OLD), path = once();
  assert.ok(!path.includes(token), "the token is not in what the launcher hands to a program");
  assert.equal((await get(path, { host: "evil.example" })).code, 403); assert.equal((await get(path, { "sec-purpose": "prefetch;prerender" })).code, 503); assert.equal((await get(path, {}, "HEAD")).code, 403);
  const first = await get(path); assert.equal(first.code, 303, "still good after all of these"); assert.equal(first.headers.location, `/?token=${token}`, "an older page gets the token in its address, as before"); assert.equal((await get(first.headers.location)).code, 200);
  const again = await get(path); assert.equal(again.code, 403); assert.match(again.text, /printed/); assert.ok(!again.text.includes(token)); assert.equal((await get("/open")).code, 403); assert.equal((await get("/open?once=x", { cookie: first.cookie })).code, 403);
  const late = once(), soon = once(), now = Date.now(); t.mock.method(Date, "now", () => now + 59_000); assert.equal((await get(soon)).code, 303); Date.now.mock.mockImplementation(() => now + 61_000); assert.equal((await get(late)).code, 403, "dead after a minute");
});
test("a page that keeps the token itself never has it in the address", async (t) => {
  const { token, get, socket, once } = await open(t, NEW), res = await get(once()), script = /<script>(.*)<\/script>/s.exec(res.text)[1]; assert.equal(res.code, 200); assert.equal(res.headers.location, undefined);
  const visit = (storage) => { let to; const kept = {}; vm.runInNewContext(script, { localStorage: { setItem: (k, v) => { if (!storage) throw new Error("blocked"); kept[k] = v; } }, location: { hash: "#town", replace: (x) => { to = x; } } }); return { to, kept }; };
  const { to, kept } = visit(true); assert.equal(to, "/#town"); assert.deepEqual({ ...kept }, { "night-shift.token": token }); assert.equal(visit(false).to, `/?token=${token}#town`, "without storage it still works");
  assert.equal((await get("/", { cookie: res.cookie })).code, 200, "a reload, or a second tab"); assert.equal(await socket(`/ws?token=${kept["night-shift.token"]}`), "open"); assert.equal((await get(`/?token=${token}`)).code, 200, "the printed link");
});

test("a file whose name carries its hash may be kept, any other not", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "night-shift-")); mkdirSync(join(root, "a")); mkdirSync(join(root, "c")); writeFileSync(join(root, "index.html"), NEW); writeFileSync(join(root, "a/voice-1a2B3c4D5e.mp3"), "0123456789"); writeFileSync(join(root, "a/plain.mp3"), "0123456789"); writeFileSync(join(root, "c/main-ABCD1234.js"), "1"); writeFileSync(join(root, "empty.txt"), "");
  const web = await serve({ root, port: 0, onConnect() {}, onAct() {} }), at = new URL(web.url), cookie = (await fetch(web.url)).headers.get("set-cookie").split(";")[0]; t.after(() => { web.close(); rmSync(root, { recursive: true, force: true }); }); const get = (path, headers) => fetch(at.origin + path, { headers: { cookie, ...headers } });
  for (const [path, type] of [["/a/voice-1a2B3c4D5e.mp3", "audio/mpeg"], ["/c/main-ABCD1234.js", "text/javascript"]]) { const r = await get(path); assert.equal(r.headers.get("cache-control"), "private, max-age=31536000, immutable"); assert.equal(r.headers.get("content-type"), type); assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.match(r.headers.get("content-security-policy"), /default-src 'none'/); assert.equal((await fetch(at.origin + path)).status, 403, "not without the cookie"); }
  for (const path of ["/", "/a/plain.mp3"]) assert.equal((await get(path)).headers.get("cache-control"), "no-store"); assert.equal(await (await get("/empty.txt")).text(), ""); assert.equal((await get("/a")).status, 404, "a folder"); assert.equal((await get("/a/..%2f..%2fetc/passwd")).status, 404);
  const part = async (range) => { const r = await get("/a/voice-1a2B3c4D5e.mp3", { range }); return [r.status, r.headers.get("content-range"), await r.text()]; };
  assert.deepEqual(await part("bytes=2-4"), [206, "bytes 2-4/10", "234"]); assert.deepEqual(await part("bytes=7-"), [206, "bytes 7-9/10", "789"]); assert.deepEqual(await part("bytes=-3"), [206, "bytes 7-9/10", "789"]); assert.deepEqual(await part("bytes=5-99"), [206, "bytes 5-9/10", "56789"]);
  assert.deepEqual(await part("bytes=10-"), [416, "bytes */10", ""]); assert.deepEqual(await part("bytes=0-1,4-5"), [200, null, "0123456789"], "several parts: all of it"); assert.equal((await fetch(`${at.origin}/a/voice-1a2B3c4D5e.mp3`, { headers: { range: "bytes=0-1" } })).status, 403);
});
test("a demo gives the files to whoever has the address, and never a way to an agent", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "night-shift-")); writeFileSync(join(root, "index.html"), NEW); const web = await serve({ root, port: 0, demo: true }), { origin } = new URL(web.url); t.after(() => { web.close(); rmSync(root, { recursive: true, force: true }); });
  assert.equal(web.url, `${origin}/?demo`); assert.equal(web.once(), `${origin}/?demo`); assert.equal((await fetch(web.url)).status, 200);
  assert.equal(await new Promise((done) => { const ws = new WebSocket(`${origin.replace("http", "ws")}/ws?token=`, { headers: { origin } }); ws.on("open", () => done("open")).on("error", () => done("refused")); }), "refused");
  assert.equal(await new Promise((done, fail) => http.get(web.url, { headers: { host: "evil.example" } }, (r) => { r.resume(); done(r.statusCode); }).on("error", fail)), 403);
});
