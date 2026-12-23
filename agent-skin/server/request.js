// What a request to the person has to show, whole and readable: nothing it does may be left out without a word.
//   visible(text)        writes characters out that cannot be seen or that turn the reading direction: \u202e. Newlines and tabs stay
//   clean(event)         the same for every text of a question, before it goes to the page
//   cutLines(lines)      {lines, cut, cutAt}: all lines, or the first and the last of very many. cut: how many are missing, cutAt: how many stand before the gap
//   wholeInput(input)    the complete input of a tool as text, one line for each name
//   askOf(...)           the parts of gate.ask that say what a call of Claude Code does
import { proposedLines, shortPath, toolDetail } from "./describe.js";

// ---- what cannot be seen
const HIDDEN = /[\0-\x08\x0b-\x1f\x7f-\x9f\xad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb\p{Cs}\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{e0000}-\u{e0fff}]/gu;
const FLAGS = /(\u{1f3f4}(?:\u{e0067}\u{e0062}(?:\u{e0065}\u{e006e}\u{e0067}|\u{e0073}\u{e0063}\u{e0074}|\u{e0077}\u{e006c}\u{e0073}))\u{e007f})/u; // England, Scotland and Wales are written with hidden letters
const JOINED = /[\p{sc=Arab}\p{sc=Syrc}\p{sc=Deva}\p{sc=Beng}\p{sc=Guru}\p{sc=Gujr}\p{sc=Orya}\p{sc=Taml}\p{sc=Telu}\p{sc=Knda}\p{sc=Mlym}\p{sc=Sinh}\p{sc=Khmr}\p{sc=Mymr}]/u, PICTURE = /\p{Extended_Pictographic}/u, TONE = /[\ufe0f\u{1f3fb}-\u{1f3ff}]/u;
const belongs = (c, at, text) => { // joiners that writing needs: inside an emoji, and in scripts whose letters join
  const before = [...text.slice(Math.max(0, at - 8), at)], next = String.fromCodePoint(text.codePointAt(at + c.length) ?? 32), last = before.at(-1) ?? "";
  if (c === "\ufe0f" || c === "\ufe0e") return PICTURE.test(last) || (/[0-9#*]/.test(last) && next === "\u20e3");
  if (c === "\u200d" && PICTURE.test(next) && PICTURE.test(before.findLast((x) => !TONE.test(x)) ?? "")) return true;
  if (c === "\u200c" || c === "\u200d") return JOINED.test(last) && JOINED.test(next);
  return c >= "\u{e0100}" && c <= "\u{e01ef}" && /\p{sc=Han}/u.test(last);
};
const written = (c) => { const n = c.codePointAt(0).toString(16); return n.length > 4 ? `\\u{${n}}` : `\\u${n.padStart(4, "0")}`; };
export const visible = (text) => String(text).split(FLAGS).map((part, i) => (i % 2 ? part : part.replace(HIDDEN, (c, at, all) => (belongs(c, at, all) ? c : written(c))))).join("");

const AS_IT_IS = new Set(["type", "id", "by", "url", "name", "value"]); // what is sent back, and addresses, which safeLink has already written out
export const clean = (e, key) => (AS_IT_IS.has(key) ? e : typeof e === "string" ? visible(e) : Array.isArray(e) ? e.map((x) => clean(x)) : e && typeof e === "object" ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, clean(v, k)])) : e);

// ---- how much of it
const MOST_LINES = 2000, LAST_LINES = 500, LONG_LINE = 4000, MOST_TEXT = 200_000;
const shorter = (text, most, how = (n) => ` …[${n} more characters]… `) => { if (text.length <= most) return text; const tail = Math.floor(most / 5), head = most - tail; return `${text.slice(0, head)}${how(text.length - most)}${text.slice(-tail)}`; };
export const cutLines = (all) => {
  const cut = Math.max(0, all.length - MOST_LINES), cutAt = MOST_LINES - LAST_LINES, kept = cut ? [...all.slice(0, cutAt), ...all.slice(-LAST_LINES)] : all;
  const most = kept.reduce((n, l) => n + Math.min(l.length, LONG_LINE), 0) > 1_000_000 ? 400 : LONG_LINE;
  return { lines: kept.map((l) => shorter(l, most)), ...(cut && { cut, cutAt }) };
};

// ---- the input of a tool that nothing here knows
const nested = (v) => { const short = JSON.stringify(v) ?? String(v); return short.length <= 100 ? short : JSON.stringify(v, null, 2); };
export const wholeInput = (input) => shorter(Object.entries(input ?? {}).map(([key, v]) => {
  const name = /^[\w.$-]+$/.test(key) ? key : JSON.stringify(key), text = typeof v === "string" ? v || '""' : nested(v);
  return text.includes("\n") ? `${name}:\n${text.split("\n").map((l) => `  ${l}`).join("\n")}` : `${name}: ${text}`; // set in, so that a text cannot look like the next name
}).join("\n"), MOST_TEXT, (n) => `\n… ${n} more characters are not shown here …\n`);

// ---- a call of Claude Code
const KNOWN = { Bash: ["command", "description", "timeout"], Edit: ["file_path", "old_string", "new_string"], Write: ["file_path", "content"], NotebookEdit: ["notebook_path", "new_source"] };
const SAID = { // what an input that is set does, as a sentence. Everything a known tool is given besides is named as it is
  dangerouslyDisableSandbox: (v) => v && "Runs outside the sandbox.", run_in_background: (v) => v && "Runs in the background.", replace_all: (v) => v && "Replaces every place where the old text stands, not only one.",
  allowed_domains: (v) => v?.length && `May reach these addresses: ${v.join(", ")}.`, edit_mode: (v) => ({ insert: "Adds a new cell.", delete: "Deletes the cell." })[v], cell_type: (v) => v && `The cell is ${v}.`, cell_id: (v) => v && `Cell: ${v}.`,
};
const windows = (texts) => { const t = texts.filter((x) => typeof x === "string").join("\n"); return /\r\n/.test(t) && !/\r(?!\n)/.test(t); };
export const askOf = (name, input = {}, options = {}, cwd) => {
  const flags = [], known = KNOWN[name], path = input.file_path ?? input.notebook_path, texts = [input.content, input.old_string, input.new_string, input.new_source];
  if (options.autoModeUnchecked) flags.push("The safety check of auto mode did not run for this.");
  if (options.blockedPath) flags.push(`Reaches a path that is not allowed yet: ${options.blockedPath}`);
  if (known) for (const [key, v] of Object.entries(input)) if (!known.includes(key) && v !== undefined && v !== null) { const said = Object.hasOwn(SAID, key) ? SAID[key](v) : `${key}: ${shorter(nested(v), 2000)}`; if (said) flags.push(said); }
  const all = proposedLines(name, input); let shown = {};
  if (all) { const crlf = windows(texts); if (crlf) flags.push("The lines end as on Windows (CR LF)."); shown = cutLines(crlf ? all.map((l) => l.replace(/\r$/, "")) : all); if (!all.length && input.edit_mode !== "delete") flags.push(name === "Write" ? "The file will be empty." : "No text is given."); }
  // One argument that is seen whole already needs no second line.
  const [, server, tool] = /^mcp__(.+?)__(.+)$/.exec(name) ?? [], detail = known && input.command ? input.command : path ? shortPath(path, cwd) : tool ? `${options.mcpServer?.name ?? server}: ${tool}` : toolDetail(input, cwd) || options.title || "";
  const entries = Object.entries(input), alone = entries.length === 1 && typeof entries[0][1] === "string" && (entries[0][1] === detail || (path && path === entries[0][1])), whole = !known && entries.length && !alone ? wholeInput(input) : "";
  return { detail: shorter(String(detail), MOST_TEXT), ...shown, ...(whole && { whole }), ...(flags.length && { flags }) };
};
