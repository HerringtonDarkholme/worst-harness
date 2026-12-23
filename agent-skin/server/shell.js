// Runs a command that the person typed with "!" in front, in their own shell, as Claude Code does.
// Only a message from the page with `shell: true` gets here; an agent cannot ask for it.
import { spawn } from "node:child_process";

const MOST = 30_000, LIMIT = 10 * 60_000;

export function runShell({ command, cwd, env, onLine = () => {} }) {
  const child = spawn(process.env.SHELL || "/bin/sh", ["-c", command], { cwd, env, stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32" });
  let out = "", cut = false, stopped = false;
  const add = (data) => { out += data; if (out.length > MOST * 2) { out = out.slice(-MOST); cut = true; } const line = out.trimEnd().split("\n").pop(); if (line) onLine(line.slice(0, 200)); };
  child.stdout.setEncoding("utf8").on("data", add); child.stderr.setEncoding("utf8").on("data", add);
  const stop = () => { if (stopped) return; stopped = true; try { process.kill(process.platform === "win32" ? child.pid : -child.pid, "SIGTERM"); } catch { child.kill(); } };
  const timer = setTimeout(stop, LIMIT);
  const done = new Promise((resolve) => {
    const end = (code, problem) => { clearTimeout(timer); if (out.length > MOST) { out = out.slice(-MOST); cut = true; } resolve({ code, out: `${cut ? "[the start was left out]\n" : ""}${problem ?? out}`.trimEnd(), stopped }); };
    child.on("error", (error) => end(1, error.message)); child.on("close", (code) => end(code ?? 1));
  });
  return { done, stop };
}

const safe = (t) => t.replaceAll("</bash-", "<\\/bash-");
export const shellNote = (command, { out, code }) => `<bash-input>${safe(command)}</bash-input>\n<bash-stdout>${safe(out)}</bash-stdout>\n<bash-exit-code>${code}</bash-exit-code>`;
export const readShellNote = (text) => text.match(/^<bash-input>([\s\S]*?)<\/bash-input>/)?.[1];
