// Serves the built page and one WebSocket to this computer only. Whoever holds the token can run commands
// through the agent, so every request must carry it and must name this exact host and origin.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { WebSocketServer } from "ws";
import { MAX_MESSAGE } from "./orders.js";

const HOST = "127.0.0.1";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream", ".hdr": "application/octet-stream", ".exr": "application/octet-stream", ".ktx2": "image/ktx2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };

export async function serve({ root, port, onConnect, onAct }) {
  const token = randomBytes(32).toString("base64url");
  const same = (given) => typeof given === "string" && given.length === token.length && Buffer.byteLength(given) === token.length && timingSafeEqual(Buffer.from(given), Buffer.from(token));
  let origin, cookie;
  // The page's own files cannot put the token in their URLs, so the page also sets it as a cookie.
  const allowed = (req, url) => req.headers.host === origin.slice("http://".length)
    && (same(url.searchParams.get("token")) || same(req.headers.cookie?.split("; ").find((c) => c.startsWith(`${cookie}=`))?.slice(cookie.length + 1)));

  const http = createServer(async (req, res) => {
    const url = URL.canParse(req.url, origin) ? new URL(req.url, origin) : null;
    const refuse = (code, text) => res.writeHead(code, { "content-type": "text/plain" }).end(text);
    if (!url || !allowed(req, url)) return refuse(403, "Open the link that night-shift printed.");
    if (req.method !== "GET") return refuse(405, "Only GET is supported.");
    let path;
    try { path = normalize(join(root, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname))); } catch { return refuse(400, "Bad path."); }
    if (!path.startsWith(root + sep)) return refuse(404, "Not found.");
    let body;
    try { body = await readFile(path); } catch { return refuse(404, "Not found."); }
    res.writeHead(200, {
      "content-type": TYPES[extname(path)] ?? "application/octet-stream",
      "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin",
      "content-security-policy": `default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob: ${origin.replace("http", "ws")}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      ...(path.endsWith(".html") && { "set-cookie": `${cookie}=${token}; HttpOnly; SameSite=Strict; Path=/` }),
    }).end(body);
  });

  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE });
  http.on("upgrade", (req, socket, head) => {
    socket.on("error", () => {});
    const url = URL.canParse(req.url, origin) ? new URL(req.url, origin) : null;
    // The token must be in the URL here: a cookie alone would be sent by other pages on this computer.
    const ok = url?.pathname === "/ws" && req.headers.origin === origin && allowed(req, url) && same(url.searchParams.get("token"));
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
    url: `${origin}/?token=${token}`,
    broadcast(events) { const text = JSON.stringify({ events }); for (const ws of sockets.clients) if (ws.readyState === ws.OPEN) ws.send(text); },
    close() { for (const ws of sockets.clients) ws.terminate(); http.close(); http.closeAllConnections(); },
  };
}
