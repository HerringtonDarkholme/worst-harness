// How a tool call is written on a block of text: one line that begins as "running" and ends with its result. The harness uses it for the main conversation;
// a theme that shows a subagent's own story (state.stories, see core.js) uses it for that.
//
//   const tale = createTale({ glass, running(id), who(e), aloud(text), focus(seconds) })
//   tale.on[e.type]?.(e)            tool, scry, tool.progress, tool.end, tool.error, denied, diff
//   tellStory(glass, tale, e)       any entry of a story: its prompt, her words and her calls
import { bare } from "./markdown.js";
import { columns, head } from "./script.js";

/** At most so many letters, and no half word at the end where words have spaces between them. */
export const clip = (t = "", n = 320) => { if (t.length <= n) return t; const s = head(t, n), at = /\s/.test(t[s.length] ?? " ") ? -1 : s.search(/\s\S{1,28}$/); return `${(at > 0 ? s.slice(0, at) : s).trimEnd()}…`; };
const STOP = /[.!?…]+["”’)\]]*(?=\s|$)|[。！？]+[」』”）]*/g, GOES_ON = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|Dr|Mr|Mrs|Ms|St|No|Fig|approx|[A-Z])\.\s*$/;
/** What an answer says first, as one plain sentence: without Markdown signs, headings, tables and code, and of a long path only its last name. */
export function gist(text = "") {
  const all = `${text}`.replace(/\r/g, "").split("\n"), said = []; let code = false, title = "", first = "";
  for (const raw of all) { const line = raw.trim(); if (/^(```|~~~)/.test(line)) { code = !code; continue; } if (!line) continue; if (code) { first ||= line; continue; } if (/^#{1,6}\s/.test(line)) { title ||= bare(line.replace(/^#+\s+|\s+#+$/g, "")); continue; } if (/^\|/.test(line) || /^([-*_=]\s*){3,}$/.test(line)) continue; const s = bare(line.replace(/^(>\s*)+/, "").replace(/^([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, "")).trim(); if (/^\*\*[^*]+\*\*:?$/.test(line) && !said.length) { title ||= s; continue; } if (s) said.push(s); if (said.length > 3) break; }
  const from = said[0] ? (/[:：]$/.test(said[0]) && said[1] ? `${said[0]} ${said[1]}` : said[0].length < 12 && said[1] ? `${/[.!?。！？…]$/.test(said[0]) ? said[0] : `${said[0]}.`} ${said[1]}` : said[0]) : title || first; let out = from;
  for (const m of from.matchAll(STOP)) { const s = from.slice(0, m.index + m[0].length); if (columns(s) >= 12 && !GOES_ON.test(s)) { out = s; break; } }
  return out.trim().replace(/\s*[:：]$/, "").replace(/(^|[\s("'“])(?:~|\/[\w@.+-]+)(?:\/[\w@.+-]+){2,}\/?(?=$|[\s)"'”,.:;!?])/g, (m, a) => `${a}${m.replace(/[.:]+$/, "").split("/").filter(Boolean).at(-1)}${/[.:]+$/.exec(m)?.[0] ?? ""}`);
}
/** The agent's own name for the tool, as a short tag. */
export const tagOf = (name = "") => { const mcp = name.match(/^mcp__(.+?)__(.+)$/); return (mcp ? mcp[1].replace(/^claude_ai_|^plugin_[^_]+_/, "") : name.split(":")[0]).replace(/_/g, " ").toUpperCase().slice(0, 18).replace(/[\ud800-\udbff]$/, ""); };
/** fx writes its tools like this. For worlds that do not show the tags in capitals. */
export const OF_FX = { "READ FILE": "read_file", "GLOB FILES": "glob_files", "GREP FILES": "grep_files", "EDIT FILE": "edit_file", "WRITE FILE": "write_file", "WEB FETCH": "web_fetch", "WEB SEARCH": "web_search", SUBAGENT: "subagent", TOOLBOX: "toolbox" };

export function createTale({ glass, running, who = () => "", aloud = () => {}, focus = () => {} }) {
  let loose = 0; const next = () => `loose ${++loose}`;
  // What the call works on. A subagent's call in the main conversation carries the name of the subagent.
  const rest = (e, most = 900) => { const own = e.name?.match(/^mcp__.+?__(.+)$/)?.[1] ?? e.name?.match(/^[^:]+: (.+)$/)?.[1]; return `${who(e)}${own ? `${own.replace(/_/g, " ")}  ` : ""}${clip(e.detail ?? e.query, most)}`; };
  const call = (e, more) => { const id = e.id ?? next(); glass.call({ id, name: tagOf(e.name ?? "Web"), skill: e.kind === "skill", detail: rest(e, more?.state === "ask" ? Infinity : 900) /* nobody should approve what they cannot see */, state: running(e.id) ? "run" : "ok", ...(e.sample && { sample: true }) /* it stands for more calls than are shown (the film of a session) */, ...more }); aloud(`${e.name ?? "Web search"}: ${clip(e.detail ?? e.query)}`); return id; };
  const settle = (e, change, name = e.name) => { if (!(e.id && glass.settle(e.id, change))) glass.call({ id: e.id ?? next(), name: tagOf(name), detail: rest({ by: e.by, name, detail: e.file }), ...change }); };
  const calls = new Map(), began = (e) => { if (e.by && e.id && !e.done) calls.set(e.id, e.by); }; /** A subagent is over: a call of it that got no end counts on no longer. */ const left = (by) => { for (const [id, b] of calls) if (b === by) { calls.delete(id); glass.settle(id, { state: "off", word: "stopped" }); } };
  const on = {
    tool(e) { began(e); call(e); }, scry(e) { began(e); call(e); },
    "tool.progress"(e) { glass.settle(e.id, { ...(e.line && { line: e.line }), ...(e.seconds && { t: e.seconds }) }); },
    "tool.end"(e) { calls.delete(e.id); if (e.id) glass.settle(e.id, e.stopped ? { state: "off", word: "stopped" } : { state: "ok", note: e.note ?? "", out: e.out }); },
    "tool.error"(e) { calls.delete(e.id); settle(e, { state: "bad", note: clip(e.detail), out: e.out }); aloud(`${e.name} failed: ${clip(e.detail)}`); }, denied(e) { calls.delete(e.id); settle(e, { state: "bad", note: `Not allowed. ${e.reason ?? ""}`.trim() }); aloud(`${e.name} was not allowed.`); },
    diff(e) { calls.delete(e.id); settle(e, { state: "ok", note: e.added !== undefined ? `+${e.added} -${e.removed}` : "", lines: e.lines, more: e.more, ...(!e.id && { open: true }) }, "Edit"); aloud(`Edited ${e.file}`); focus(4.2); },
  };
  return { on, call, settle, left, next, get loose() { return loose; }, set loose(n) { loose = n; } };
}

/** One entry of a subagent's story. Its prompt was written by the agent, not by the person, and says so. */
export function tellStory(glass, tale, e) {
  if (e.type === "prompt") glass.add("you", `Task from the main agent: ${e.text}`); else if (e.type === "text") glass.stream(e.id, e.text); else if (e.type === "note") glass.add("dim", e.text); else tale.on[e.type]?.(e);
}
