// The person's own shortcuts and earlier prompts, as Claude Code keeps them on this computer. Both are only read, and go only to the page.
import { open, readFile } from "node:fs/promises";
import { unwatchFile, watchFile } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const HOME = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");

// Calls `tell` with the blocks of keybindings.json now and after every change. Only names of keys and actions are passed on.
export function followKeys(tell, path = join(HOME, "keybindings.json")) {
  let last = "[]", closed = false;
  const read = async () => {
    const blocks = [];
    try {
      const { bindings } = JSON.parse(await readFile(path, "utf8"));
      for (const b of Array.isArray(bindings) ? bindings : []) if (typeof b?.context === "string" && b.bindings && typeof b.bindings === "object") blocks.push({ context: b.context.slice(0, 40), bindings: Object.fromEntries(Object.entries(b.bindings).slice(0, 200).map(([k, v]) => [k.slice(0, 60), typeof v === "string" ? v.slice(0, 80) : null])) });
    } catch (error) { if (error.code !== "ENOENT") return; /* half written: the next look finds it whole */ }
    const text = JSON.stringify(blocks); if (closed || text === last) return; last = text; tell(blocks);
  };
  watchFile(path, { interval: 1500 }, read); read();
  return { get blocks() { return JSON.parse(last); }, close() { closed = true; unwatchFile(path, read); } };
}

// What was typed to Claude Code in this folder before, oldest first.
const TAIL = 6 * 1024 * 1024, MOST = 300;
export async function earlierPrompts(cwd, path = join(HOME, "history.jsonl")) {
  let file; try { file = await open(path); } catch { return []; }
  try {
    const { size } = await file.stat(), from = Math.max(0, size - TAIL), data = Buffer.alloc(size - from); await file.read(data, 0, data.length, from); const out = [];
    for (const line of data.toString("utf8").split("\n").slice(from ? 1 : 0)) {
      let d; try { d = JSON.parse(line); } catch { continue; } if (d.project !== cwd || typeof d.display !== "string") continue;
      const text = d.display.replace(/\[Pasted text #(\d+)[^\]]*\]/g, (whole, n) => { const p = d.pastedContents?.[n]; return typeof p?.content === "string" ? p.content : whole; }).trim(); if (text && text.length < 20_000 && text !== out[out.length - 1]) out.push(text);
    }
    return out.slice(-MOST);
  } finally { await file.close(); }
}
