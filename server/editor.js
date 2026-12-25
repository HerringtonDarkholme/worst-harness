// Opens a text in the person's own editor and hands it back each time it is saved there.
// $VISUAL or $EDITOR is used when it opens a window of its own. An editor that needs a terminal (vim, nano) cannot, so the system's text editor opens instead.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, unwatchFile, watchFile, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join } from "node:path";
import { find } from "./find.js";
import { system32 } from "./path.js";

const WINDOWED = /^(code|code-insiders|codium|cursor|windsurf|zed|subl|sublime_text|mate|bbedit|atom|gedit|kate|gvim|mvim|idea|webstorm|pycharm|notepad(\.exe)?|open|xdg-open)$/i;
const MAX = 200_000;

export function createEditors() {
  const open = new Map(); // folder of the file -> file
  const system = { darwin: ["open", "-t"], win32: [system32("notepad.exe")] }[process.platform] ?? ["xdg-open"], full = (name) => (isAbsolute(name) ? name : find(name)); // a full path, see path.js
  const forget = (dir) => { unwatchFile(open.get(dir)); open.delete(dir); try { rmSync(dir, { recursive: true, force: true }); } catch { /* already gone */ } };
  return {
    edit(text, { view, most = view ? 5_000_000 : MAX, onSave, onProblem }) { // view: only to be read, under this name
      if (typeof text !== "string" || text.length > most) return onProblem("That text is too long for the editor.");
      const wanted = (process.env.VISUAL || process.env.EDITOR || "").trim().split(/\s+/).filter(Boolean), own = wanted.length && WINDOWED.test(basename(wanted[0])) ? full(wanted[0]) : null, mine = own && !/\.(cmd|bat)$/i.test(own), [name, ...args] = mine ? wanted : system, command = mine ? own : full(name);
      if (!command) return onProblem(`${name} was not found on this computer.`);
      const dir = mkdtempSync(join(tmpdir(), "worst-harness-")), path = join(dir, typeof view === "string" ? view : view ? "conversation.md" : "prompt.md");
      writeFileSync(path, text, { mode: 0o600 }); open.set(dir, path);
      const child = spawn(command, [...args, path], { stdio: "ignore", detached: true });
      child.on("error", () => { forget(dir); onProblem(`${command} could not be started.`); }); child.unref();
      if (wanted.length && !mine) onProblem(`${basename(wanted[0])} needs a terminal or was not found, so the text editor of this computer opened instead.`);
      if (!view) {
        let last = text;
        watchFile(path, { interval: 400 }, (now) => { if (!now.mtimeMs) return; let next; try { next = readFileSync(path, "utf8"); } catch { return; } next = next.replace(/\r\n/g, "\n").replace(/\n$/, ""); if (next !== last && next.length <= MAX) { last = next; onSave(next); } });
      }
      for (const old of [...open.keys()].slice(0, -8)) forget(old);
    },
    close() { for (const dir of [...open.keys()]) forget(dir); },
  };
}
