// Retells a saved session as core events. It only reads: nothing here runs a tool or asks a question again.
import { oneLine, proposedDiff, shortPath, toolDetail } from "./describe.js";
import { readShellNote } from "./shell.js";

const MOST = 100;
const HIDDEN = new Set(["AskUserQuestion", "ExitPlanMode", "EnterPlanMode", "TodoWrite", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet", "ToolSearch"]);
const textOf = (content) => (typeof content === "string" ? content : (content ?? []).map((part) => (part.type === "text" ? part.text : "")).filter(Boolean).join("\n"));

export function retell(messages, cwd) {
  const failed = new Map(), events = [];
  const mine = messages.filter((m) => !m.parent_tool_use_id);
  for (const m of mine) for (const part of Array.isArray(m.message?.content) ? m.message.content : []) if (part.type === "tool_result" && part.is_error) failed.set(part.tool_use_id, oneLine(textOf(part.content).replace(/<\/?tool_use_error>/g, ""), 200));

  for (const m of mine) {
    const content = m.message?.content;
    if (m.type === "user") {
      if (m.isCompactSummary) { events.push({ type: "text", id: m.uuid, from: "app", text: "What came before this was compacted into a summary.", final: true }); continue; }
      // Notes that Claude Code adds itself, such as "a background shell finished", are not something the person said.
      if (m.is_meta || m.origin) continue;
      const images = Array.isArray(content) ? content.filter((part) => part.type === "image").length : 0;
      const shell = readShellNote(textOf(content)); if (shell !== undefined) { events.push({ type: "prompt", id: m.uuid, text: `! ${shell}` }); continue; }
      const raw = textOf(content), command = raw.match(/<command-name>(.*?)<\/command-name>/s)?.[1], args = raw.match(/<command-args>(.*?)<\/command-args>/s)?.[1] ?? "";
      const text = command ? `${command} ${args}`.trim() : raw.replace(/<system-reminder>.*?<\/system-reminder>/gs, "").trim();
      if (text.startsWith("[Request interrupted")) events.push({ type: "interrupt" });
      else if ((text || images) && !/^<(local-command|bash-std|task-notification)/.test(text)) events.push({ type: "prompt", id: m.uuid, text, ...(images && { images }) });
    } else if (m.type === "assistant") {
      for (const [i, part] of (Array.isArray(content) ? content : []).entries()) {
        if (part.type === "text" && part.text.trim()) events.push({ type: "text", id: `${m.uuid}:${i}`, text: part.text, final: m.message.stop_reason !== "tool_use" });
        if (part.type !== "tool_use" || HIDDEN.has(part.name)) continue;
        const { id, name, input } = part, detail = toolDetail(input, cwd), diff = proposedDiff(name, input);
        if (failed.has(id)) events.push({ type: "tool", id, name, detail, done: true }, { type: "tool.error", id, name, detail: failed.get(id) });
        // The file as it was before a Write is not saved, so a Write shows only its new lines.
        else if (diff) events.push({ type: "diff", id, file: shortPath(input.file_path, cwd), ...diff });
        else if (name === "WebSearch" || name === "WebFetch") events.push({ type: "scry", id, name, query: input.query ?? input.url, done: true });
        else events.push({ type: "tool", id, name, detail, done: true });
      }
    }
  }
  if (events.length <= MOST) return events;
  return [{ type: "text", id: "left-out", from: "app", text: `${events.length - MOST} older entries of this session are not shown here.`, final: true }, ...events.slice(-MOST)];
}
