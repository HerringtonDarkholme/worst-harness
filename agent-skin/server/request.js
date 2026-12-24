// What a request to the person has to show, whole and readable: nothing it does may be left out without a word.
//   clean(event)         visible() for every text of a question, before it goes to the page
//   partsOf(...)         what gate.ask shows of a request: {detail, lines, cut, cutAt, whole, flags}. What had to be left out makes the request `careful`,
//                        and full() gives all of it, to be opened in an editor
//   askOf(...)           the parts of gate.ask that say what a call of Claude Code does
import { oneLine, proposedLines, shortPath, toolDetail } from "./describe.js";
import { exact, inOneLine, visible } from "./visible.js";

export { visible };

// ---- before it goes to the page
const AS_IT_IS = new Set(["type", "id", "by", "url", "name", "value"]); // what is sent back, and addresses, which safeLink has already written out
// The text that a form begins with is shown, so it is written out too. readForm puts the original back when it was left as it is.
export const clean = (e, key) => (AS_IT_IS.has(key) ? e : e?.type === "text" && typeof e.value === "string" && "label" in e ? { ...clean({ ...e, value: null }), value: visible(e.value) } : typeof e === "string" ? visible(e) : Array.isArray(e) ? e.map((x) => clean(x)) : e && typeof e === "object" ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, clean(v, k)])) : e);

// ---- how much of it
const MOST_LINES = 2000, LAST_LINES = 500, LONG_LINE = 4000, MOST_TEXT = 200_000;
const shorter = (text, most, tell, how = (n) => ` …[${n} more characters]… `) => { if (text.length <= most) return text; tell(); most = Math.floor(most); const tail = Math.floor(most / 5), head = most - tail; return `${text.slice(0, head)}${how(text.length - most)}${text.slice(-tail)}`; };
const cutLines = (all, tell) => {
  const cut = Math.max(0, all.length - MOST_LINES), cutAt = MOST_LINES - LAST_LINES, kept = cut ? [...all.slice(0, cutAt), ...all.slice(-LAST_LINES)] : all;
  const most = kept.reduce((n, l) => n + Math.min(l.length, LONG_LINE), 0) > 1_000_000 ? 400 : LONG_LINE;
  if (cut) tell();
  return { lines: kept.map((l) => shorter(l, most, tell)), ...(cut && { cut, cutAt }) };
};

// The input of a tool that nothing here knows, one line for each name.
const nested = (v) => { const short = JSON.stringify(v) ?? String(v); return short.length <= 100 ? short : JSON.stringify(v, null, 2); };
const listed = (input) => Object.entries(input).map(([key, v]) => {
  const name = /^[\w.$-]+$/.test(key) ? key : exact(JSON.stringify(key)), text = typeof v === "string" ? v || '""' : nested(v);
  return text.includes("\n") ? `${name}:\n${text.split("\n").map((l) => `  ${l}`).join("\n")}` : `${name}: ${text}`; // set in, so that a text cannot look like the next name
}).join("\n");
// Long values are shortened one by one, inside lists and objects too, so that every name stays in sight.
const eachShorter = (v, most, tell) => (typeof v === "string" ? shorter(v, most, tell) : Array.isArray(v) ? v.map((x) => eachShorter(x, most, tell)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, eachShorter(x, most, tell)])) : v);
const wholeInput = (input, tell) => {
  let text = listed(input);
  for (let most = MOST_TEXT / 2; text.length > MOST_TEXT && most > 50; most /= 2) text = listed(eachShorter(input, most, tell));
  return shorter(text, MOST_TEXT, tell, (n) => `\n… ${n} more characters are not shown here, with names of arguments among them …\n`);
};

export const partsOf = ({ detail = "", lines, input, flags = [] }) => {
  let short = false; const tell = () => { short = true; }, said = flags.filter(Boolean).map(inOneLine);
  const parts = { detail: shorter(String(detail), MOST_TEXT, tell), ...(lines && cutLines(lines, tell)), ...(input && { whole: wholeInput(input, tell) }), ...(said.length && { flags: said.map((f) => shorter(f, 2000, tell)) }) };
  return { ...parts, ...(short && { careful: true, full: () => visible([detail, ...said, ...(lines ? ["", ...lines] : []), ...(input ? ["", listed(input)] : [])].join("\n")) }) };
};

// ---- a call of Claude Code
const KNOWN = { Bash: ["command", "description", "timeout"], Edit: ["file_path", "old_string", "new_string"], Write: ["file_path", "content"], NotebookEdit: ["notebook_path", "new_source"] };
const SAID = { // what an input that is set does, as a sentence. Everything a known tool is given besides, or in another form, is named as it is
  dangerouslyDisableSandbox: (v) => (v ? "Runs outside the sandbox." : ""), run_in_background: (v) => (v ? "Runs in the background." : ""), replace_all: (v) => (v ? "Replaces every place where the old text stands, not only one." : ""),
  allowed_domains: (v) => (Array.isArray(v) ? v.length && `May reach these addresses: ${v.map(exact).join(", ")}.` : null), edit_mode: (v) => (v === "replace" ? "" : v === "insert" ? "Adds a new cell." : v === "delete" ? "Deletes the cell." : null), cell_type: (v) => `The cell is ${exact(v)}.`, cell_id: (v) => `Cell: ${exact(v)}.`,
};
const endsOf = (text) => { const all = String(text ?? "").match(/\r?\n/g) ?? [], two = all.filter((x) => x.length > 1).length; return !all.length ? "" : !two ? "LF" : two === all.length ? "CR LF" : "mixed"; };
// What the line ends are, and what an edit does to them: neither can be seen in the lines themselves.
const aboutEnds = (name, input) => {
  const text = input.content ?? input.new_source ?? input.new_string, ends = endsOf(text), was = endsOf(input.old_string), last = (t) => /\n$/.test(t);
  return [
    ends === "CR LF" && was !== "LF" && "The lines end as on Windows (CR LF).", ends === "mixed" && "Some lines end with CR LF, others with LF.",
    name === "Edit" && was && ends && was !== ends && `The line ends change from ${was} to ${ends}.`,
    name === "Edit" && input.old_string && input.new_string && last(input.old_string) !== last(input.new_string) && (last(input.old_string) ? "The line end after the last line goes away." : "A line end is added after the last line."),
  ];
};
export const isTool = (name) => /^mcp__(.+?)__(.+)$/s.exec(name);
export const askOf = (name, given, options = {}, cwd) => {
  const input = given ?? {}, known = Object.hasOwn(KNOWN, name) && KNOWN[name], flags = [], short = (path) => exact(inOneLine(shortPath(String(path), cwd)));
  if (options.autoModeUnchecked) flags.push("The safety check of auto mode did not run for this.");
  if (options.blockedPath) flags.push(`Reaches a path that is not allowed yet: ${exact(options.blockedPath)}`);
  if (known) for (const [key, v] of Object.entries(input)) if (!known.includes(key) && v !== undefined && v !== null) flags.push((Object.hasOwn(SAID, key) ? SAID[key](v) : null) ?? `${exact(key)}: ${JSON.stringify(v)}`);
  const all = proposedLines(name, Object.fromEntries(Object.entries(input).map(([k, v]) => [k, typeof v === "string" && known ? v.replace(/\r\n/g, "\n") : v]))); // aboutEnds says what is left out here
  if (all) { flags.push(...aboutEnds(name, input)); if (!all.length && input.edit_mode !== "delete") flags.push(name === "Write" ? "The file will be empty." : "No text is given."); }
  // The server says which tool of which server runs. Everything else about it, such as a path or a name to show, comes from that server or from the model.
  const [, server, tool] = isTool(name) ?? [], path = known ? input[known[0]] : input.file_path ?? input.notebook_path;
  const detail = tool ? exact(oneLine(`${options.mcpServer?.name ?? server}: ${tool}`, 300)) : name === "Bash" ? exact(input.command ?? "") : path ? short(path) : known ? "" : toolDetail(input, cwd) || options.title || "";
  // One argument that is seen whole already needs no second line.
  const entries = Object.entries(input), alone = !tool && entries.length === 1 && typeof entries[0][1] === "string" && (entries[0][1] === detail || path === entries[0][1]);
  if (known && !input[known[0]]) flags.push(`Claude did not say ${name === "Bash" ? "which command" : "which file"}.`);
  return partsOf({ detail, flags, ...(all && { lines: all }), ...(!known && entries.length && !alone && { input }) });
};
