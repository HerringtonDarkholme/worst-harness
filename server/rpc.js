// Talks to the program of an agent, one JSON message a line, in both directions: `codex app-server` (codex.js) and `fx acp` (fx.js).
//   program, before    what is started, and the words that make it listen; `args` of the person come behind them
//   label              its name in a sentence, "Codex"
//   reasons            true: what it wrote last to its error output says why it ended by itself
//   jsonrpc            true: every message says that it is JSON-RPC 2.0, as ACP wants it
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { find, started } from "./find.js";
import { theirs } from "./path.js";

const nothing = (program) => fileURLToPath(new URL(`no-${program}-here`, import.meta.url)); // a full path to nothing, so that it ends like a program that was taken away
const quoted = (program) => (a) => { if (/["%\r\n]/.test(a)) throw new Error(`An argument with a quotation mark or a per cent sign cannot be handed on to ${program} on Windows. Put it into its own settings.`); return `"${a}"`; }; // through cmd.exe
export function createRpc({ program, before, label, reasons = false, jsonrpc = false, cwd, args = [], onNotice, onRequest, onClose }) {
  const { file, shell } = started(find(program) ?? nothing(program)), child = spawn(file, [...before, ...(shell ? args.map(quoted(program)) : args)], { cwd, env: theirs(), shell, stdio: ["pipe", "pipe", reasons ? "pipe" : "ignore"], windowsHide: true }), calls = new Map();
  let count = 0, over = "", said = "";
  const send = (message) => { if (!over) child.stdin.write(`${JSON.stringify(jsonrpc ? { jsonrpc: "2.0", ...message } : message)}\n`); };
  const stop = (why) => {
    if (over) return;
    over = why;
    for (const { reject } of calls.values()) reject(new Error(why));
    calls.clear();
    onClose(why);
  };
  child.stdin.on("error", () => {});
  child.on("error", (error) => stop(error.code === "ENOENT" ? `The ${program} program was not found.` : error.message));
  child.stderr?.setEncoding("utf8").on("data", (d) => { said = (said + d).slice(-2000); });
  const gone = new Promise((resolve) => child.on("close", (code) => { const why = code ? said.trim().split("\n").find((l) => l.trim())?.trim().slice(0, 300) : ""; stop(`${label} ended${why ? `: ${why}` : "."}`); resolve(); }));
  createInterface({ input: child.stdout }).on("line", (line) => {
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (m.method && m.id !== undefined) return onRequest(m);
    if (m.method) return onNotice(m.method, m.params ?? {});
    const call = calls.get(m.id);
    calls.delete(m.id);
    if (m.error) call?.reject(Object.assign(new Error(m.error.message), { code: m.error.code, data: m.error.data })); else call?.resolve(m.result);
  });
  return {
    ask: (method, params) => new Promise((resolve, reject) => {
      if (over) return reject(new Error(over));
      calls.set(++count, { resolve, reject });
      send({ id: count, method, params });
    }),
    tell: (method, params) => send({ method, ...(params && { params }) }),
    reply: (id, result) => send({ id, result }),
    refuse: (id, message) => send({ id, error: { code: -32601, message } }),
    // It leaves by itself when its input ends. It gets a moment for that.
    async close() {
      stop(`${label} was stopped.`);
      child.stdin.end();
      const force = setTimeout(() => child.kill("SIGTERM"), 2500);
      await gone;
      clearTimeout(force);
    },
  };
}
