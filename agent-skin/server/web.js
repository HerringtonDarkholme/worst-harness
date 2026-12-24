// Serves the built page and one WebSocket to this computer only. Whoever holds the token can run commands
// through the agent, so the socket asks for it, and for this exact host and origin.
//   The cookie holds a second value, the pass, which gets the files of the page and nothing else: browsers send
//   a cookie to every port of this computer, so any other server here can read it.
//   once(used) makes an address for the browser to be opened with. It works one time, within a minute, so that the
//   token is never among the arguments of a program. A page that says it keeps the token itself (KEEPS) gets it
//   into its own storage and stands at a plain address. An older page gets it in the address, as before.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { open as openFile, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { WebSocketServer } from "ws";
import { MAX_MESSAGE } from "./orders.js";

const HOST = "127.0.0.1";
const KEEPS = /<meta name="night-shift-token" content="stored">/, ONCE = 60_000;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream", ".hdr": "application/octet-stream", ".exr": "application/octet-stream", ".ktx2": "image/ktx2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".opus": "audio/ogg", ".m4a": "audio/mp4" };
// The files beside a page that is built in parts carry a hash of their content in their name (build.mjs --split), so they never change.
const LASTING = /^[ac][\\/][\w.-]+-[A-Za-z0-9]{8,10}\.\w+$/;
/** The part of a file that a request asks for: {from, to}, null for all of it, false when there is no such part. Only one part at a time. */
const partOf = (range, size) => {
  const [, a, b] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? []; if (a === undefined || (!a && !b)) return null;
  const from = a ? Number(a) : Math.max(0, size - Number(b)), to = a && b ? Math.min(Number(b), size - 1) : size - 1; return from <= to && from < size ? { from, to } : false;
};

/** film: what the page asks for as film.json; then there is no way to an agent either. demo: only the files, for everybody on this computer who has the address, and no way to an agent. */
export async function serve({ root, port, onConnect, onAct, demo = false, film = null }) {
  const secret = () => randomBytes(32).toString("base64url"), token = secret(), pass = secret(), open = new Map();
  const same = (given, wanted) => typeof given === "string" && given.length === wanted.length && Buffer.byteLength(given) === wanted.length && timingSafeEqual(Buffer.from(given), Buffer.from(wanted));
  let origin, cookie;
  const here = (req) => req.headers.host === origin.slice("http://".length), holds = (url) => same(url.searchParams.get("token"), token);
  const passed = (req) => !!req.headers.cookie?.split("; ").some((c) => c.startsWith(`${cookie}=`) && same(c.slice(cookie.length + 1), pass));
  const stamp = () => ({ "set-cookie": `${cookie}=${pass}; HttpOnly; SameSite=Strict; Path=/` });
  const spend = (code) => { const until = open.get(code); open.delete(code); if (!until || until.at <= Date.now()) return false; until.used?.(); return true; };

  const http = createServer(async (req, res) => {
    const url = URL.canParse(req.url, origin) ? new URL(req.url, origin) : null;
    const refuse = (code, text) => res.writeHead(code, { "content-type": "text/plain" }).end(text);
    if (!url || !here(req)) return refuse(403, "Open the link that worst-harness printed.");
    if (url.pathname === "/open" && req.method === "GET") {
      // A browser that only looks ahead must not use the address up.
      if (/prefetch|prerender/.test(`${req.headers["sec-purpose"]} ${req.headers.purpose}`)) return refuse(503, "Not ahead of time.");
      if (!spend(url.searchParams.get("once"))) return refuse(403, "This address works only once, and only for a minute. Open the link that worst-harness printed in the terminal.");
      const page = await readFile(join(root, "index.html"), "utf8").catch(() => ""), safe = { "cache-control": "no-store", "referrer-policy": "no-referrer", ...stamp() };
      if (!KEEPS.test(page)) return res.writeHead(303, { ...safe, location: `/?token=${token}` }).end(); // the browser carries the part after # along
      return res.writeHead(200, { ...safe, "content-type": TYPES[".html"], "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" })
        .end(`<!doctype html><title>worst-harness</title><script>let kept = false; try { localStorage.setItem("night-shift.token", "${token}"); kept = true; } catch {} location.replace((kept ? "/" : "/?token=${token}") + location.hash);</script>`);
    }
    if (!demo && !holds(url) && !passed(req)) return refuse(403, "Open the link that worst-harness printed.");
    if (req.method !== "GET") return refuse(405, "Only GET is supported.");
    if (film && url.pathname === "/film.json") return res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin" }).end(JSON.stringify(film));
    let path;
    try { path = normalize(join(root, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname))); } catch { return refuse(400, "Bad path."); }
    if (!path.startsWith(root + sep)) return refuse(404, "Not found.");
    let file, size;
    try { file = await openFile(path); const about = await file.stat(); if (!about.isFile()) throw new Error("not a file"); size = about.size; } catch { file?.close().catch(() => {}); return refuse(404, "Not found."); }
    const part = partOf(req.headers.range, size); if (part === false) { file.close().catch(() => {}); return res.writeHead(416, { "content-range": `bytes */${size}` }).end(); }
    res.writeHead(part ? 206 : 200, {
      "content-type": TYPES[extname(path)] ?? "application/octet-stream",
      "content-length": part ? part.to - part.from + 1 : size, "accept-ranges": "bytes", ...(part && { "content-range": `bytes ${part.from}-${part.to}/${size}` }),
      "cache-control": LASTING.test(path.slice(root.length + 1)) ? "private, max-age=31536000, immutable" : "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin",
      "content-security-policy": `default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob: ${origin.replace("http", "ws")}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      ...(path.endsWith(".html") && stamp()),
    });
    // Read piece by piece: a model of several megabytes does not lie in memory for every request.
    if (!size) { file.close().catch(() => {}); return res.end(); }
    file.createReadStream(part ? { start: part.from, end: part.to } : {}).on("error", () => res.destroy()).pipe(res).on("close", () => file.close().catch(() => {}));
  });

  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE });
  http.on("upgrade", (req, socket, head) => {
    socket.on("error", () => {});
    const url = URL.canParse(req.url, origin) ? new URL(req.url, origin) : null;
    // Only the token itself opens this, never the cookie.
    const ok = !demo && !film && url?.pathname === "/ws" && req.headers.origin === origin && here(req) && holds(url);
    if (!ok) return socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
    sockets.handleUpgrade(req, socket, head, (ws) => {
      const send = (events) => ws.readyState === ws.OPEN && ws.send(JSON.stringify({ events }));
      ws.on("error", () => {});
      ws.on("message", (data) => {
        let message;
        try { message = JSON.parse(data); } catch { return; }
        if (typeof message?.act === "string") onAct(message.act, message.payload && typeof message.payload === "object" ? message.payload : {}, send);
      });
      onConnect(send);
    });
  });

  await new Promise((resolve, reject) => { http.once("error", reject); http.listen(port, HOST, resolve); });
  origin = `http://${HOST}:${http.address().port}`;
  cookie = `night_shift_${http.address().port}`;
  return {
    url: demo ? `${origin}/?demo` : `${origin}/?token=${token}`,
    once(used) { if (demo) { used?.(); return `${origin}/?demo`; } const now = Date.now(); for (const [code, until] of open) if (until.at <= now) open.delete(code); const code = secret(); open.set(code, { at: now + ONCE, used }); return `${origin}/open?once=${code}`; },
    broadcast(events) { const text = JSON.stringify({ events }); for (const ws of sockets.clients) if (ws.readyState === ws.OPEN) ws.send(text); },
    close() { for (const ws of sockets.clients) ws.terminate(); http.close(); http.closeAllConnections(); },
  };
}
