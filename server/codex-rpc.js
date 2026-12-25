// Talks to `codex app-server`: one JSON message a line, in both directions.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { find, started } from "./find.js";
import { theirs } from "./path.js";

const NONE = fileURLToPath(new URL("no-codex-here", import.meta.url)); // a full path to nothing, so that it ends like a program that was taken away
const quoted = (a) => { if (/["%\r\n]/.test(a)) throw new Error("An argument with a quotation mark or a per cent sign cannot be handed on to codex on Windows. Put it into config.toml."); return `"${a}"`; }; // through cmd.exe
export function createRpc({ cwd, args = [], onNotice, onRequest, onClose }) {
  const { file, shell } = started(find("codex") ?? NONE), child = spawn(file, ["app-server", ...(shell ? args.map(quoted) : args)], { cwd, env: theirs(), shell, stdio: ["pipe", "pipe", "ignore"], windowsHide: true }), calls = new Map();
  let count = 0, over = "";
  const send = (message) => { if (!over) child.stdin.write(`${JSON.stringify(message)}\n`); };
  const stop = (why) => {
    if (over) return;
    over = why;
    for (const { reject } of calls.values()) reject(new Error(why));
    calls.clear();
    onClose(why);
  };
  child.stdin.on("error", () => {});
  child.on("error", (error) => stop(error.code === "ENOENT" ? "The codex program was not found." : error.message));
  const gone = new Promise((resolve) => child.on("close", () => { stop("Codex ended."); resolve(); }));
  createInterface({ input: child.stdout }).on("line", (line) => {
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (m.method && m.id !== undefined) return onRequest(m);
    if (m.method) return onNotice(m.method, m.params ?? {});
    const call = calls.get(m.id);
    calls.delete(m.id);
    if (m.error) call?.reject(new Error(m.error.message)); else call?.resolve(m.result);
  });
  return {
    ask: (method, params) => new Promise((resolve, reject) => {
      if (over) return reject(new Error(over));
      calls.set(++count, { resolve, reject });
      send({ id: count, method, params });
    }),
    tell: (method) => send({ method }),
    reply: (id, result) => send({ id, result }),
    refuse: (id, message) => send({ id, error: { code: -32601, message } }),
    // Codex leaves by itself when its input ends. It gets a moment for that.
    async close() {
      stop("Codex was stopped.");
      child.stdin.end();
      const force = setTimeout(() => child.kill("SIGTERM"), 2500);
      await gone;
      clearTimeout(force);
    },
  };
}
