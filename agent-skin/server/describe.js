// Small pure helpers: turning an agent's tool inputs and results into the short texts a skin shows.
import { homedir } from "node:os";
import { isAbsolute, relative, sep } from "node:path";
import { exact, inOneLine } from "./visible.js";

export const MODES = { plan: "Plan", default: "Manual", acceptEdits: "Accept edits", auto: "Auto", dontAsk: "Don't ask", bypassPermissions: "Bypass" };

export const oneLine = (text, max = 160) => {
  const line = String(text ?? "").replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1).replace(/[\ud800-\udbff\u200d]+$/, "").trimEnd()}…` : line;
};

export const lastLine = (text, max = 160) => oneLine(String(text ?? "").trimEnd().split("\n").at(-1), max);

export const shortPath = (path, cwd) => {
  if (!path || !isAbsolute(path)) return path ?? "";
  const inside = relative(cwd, path);
  if (!inside.startsWith("..")) return inside.split(sep).join("/") || ".";
  return path.startsWith(homedir() + sep) ? `~${path.slice(homedir().length)}` : path;
};

// "claude-opus-5-6" and "opus" are both "Opus". An id from another provider keeps its own name.
export const family = (id) => {
  const name = String(id ?? "").match(/opus|sonnet|haiku|fable/i)?.[0].toLowerCase();
  return name ? name[0].toUpperCase() + name.slice(1) : String(id ?? "");
};

export const toolDetail = (input = {}, cwd) => {
  const path = input.file_path ?? input.notebook_path;
  if (path) return shortPath(path, cwd);
  if (input.command) return input.command;
  if (input.skill) return oneLine(`${input.skill}${input.args ? `  ${input.args}` : ""}`, 200);
  if (input.pattern) return input.path ? `${input.pattern} in ${shortPath(input.path, cwd)}` : input.pattern;
  const first = input.query ?? input.url ?? input.skill ?? input.description ?? Object.values(input).find((v) => typeof v === "string");
  return oneLine(first ?? "", 200);
};

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// A command's output in a few words: the line itself when it is the only one or sums the rest up, otherwise how many lines there were.
export const outputNote = (text) => {
  const lines = String(text ?? "").trimEnd().split("\n").filter((l) => l.trim()), last = lines.at(-1) ?? "";
  return !lines.length ? "" : lines.length === 1 || /\b(pass(ed)?|fail(ed|ures?)?|errors?|warnings?|done|built|success|complete[d]?|finished|\d+ (files?|tests?|packages?))\b/i.test(last) ? oneLine(last, 120) : count(lines.length, "line");
};
// The result of a finished call in a few words. Empty when there is nothing short to say.
export const resultNote = (name, result) => {
  if (!result || typeof result !== "object") return "";
  if (name === "Bash") return result.interrupted ? "interrupted" : outputNote(result.stdout || result.stderr);
  if (name === "Read") return result.file?.numLines !== undefined ? count(result.file.numLines - (result.file.numLines > 1 && String(result.file.content ?? "").endsWith("\n") ? 1 : 0), "line") : result.type === "image" ? "picture" : "";
  if (name === "Grep") return result.numMatches !== undefined ? count(result.numMatches, "match", "matches") : result.mode === "content" && result.numLines !== undefined ? count(result.numLines, "line") : result.numFiles !== undefined ? count(result.numFiles, "file") : "";
  if (name === "Glob") return result.numFiles !== undefined ? count(result.numFiles, "file") : "";
  if (name === "WebSearch") return count((result.results ?? []).reduce((n, r) => n + (r.content?.length ?? 0), 0), "result");
  if (name === "Skill") return "loaded";
  if (name === "WebFetch") return result.code ? `${result.code}, ${Math.max(1, Math.round(result.bytes / 1024))} KB` : "";
  return "";
};

// What a finished command did to git, from Claude Code's own reading of it.
export const shipped = (git) => {
  if (!git) return [];
  const { commit, push, branch, pr } = git;
  return [
    commit && { kind: "commit", text: `${{ committed: "Committed", amended: "Amended", "cherry-picked": "Picked" }[commit.kind] ?? "Committed"} ${commit.sha.slice(0, 7)}${commit.branch ? ` on ${commit.branch}` : ""}` },
    push && { kind: "push", text: `Pushed ${push.branch}` },
    branch && { kind: branch.action === "merged" ? "merge" : "rebase", text: `${branch.action === "merged" ? "Merged" : "Rebased onto"} ${branch.ref}` },
    pr && pr.changed !== false && { kind: "pr", text: `Pull request #${pr.number} ${pr.action.replaceAll("-", " ")}`, ...(/^https:\/\//.test(pr.url ?? "") && { url: pr.url }) },
  ].filter(Boolean);
};

// The output an opened call shows: the end of a command's output, the start of anything else. A file that was read is left out.
export const resultText = (name, content) => {
  if (name === "Read") return "";
  const text = (typeof content === "string" ? content : (content ?? []).map((c) => c.text ?? "").join("\n")).replace(/<\/?tool_use_error>/g, "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").trimEnd(), lines = text.split("\n");
  return (name === "Bash" || name === "Shell" ? lines.slice(-40) : lines.slice(0, 40)).map((l) => l.slice(0, 240)).join("\n");
};

const FILLER = new Set("a an the and or then to of in on for with my our your this that it is are be please can could you i we me would like want need lets let's just now so".split(" "));

// Names the task after the first few telling words of the prompt.
export const questName = (prompt) => {
  const words = oneLine(prompt, 400).split(/[.!?:;](?:\s|$)/)[0].split(" ");
  const telling = words.filter((w) => w && !FILLER.has(w.toLowerCase().replace(/[^\w']/g, "")));
  const name = oneLine((telling.length ? telling : words).slice(0, 4).join(" ").replace(/[,"'`]+$|^["'`]+/g, ""), 32);
  return name ? name[0].toUpperCase() + name.slice(1) : "Task";
};

const DIFF_LINES = 200;
const asDiff = (lines) => ({
  lines: lines.slice(0, DIFF_LINES),
  added: lines.filter((l) => l[0] === "+").length,
  removed: lines.filter((l) => l[0] === "-").length,
  ...(lines.length > DIFF_LINES && { more: lines.length - DIFF_LINES }),
});
const split = (text) => (text ? text.replace(/\n$/, "").split("\n") : []);
const changed = (lines) => lines.filter((l) => l[0] === "+" || l[0] === "-").map((l) => `${l[0]} ${l.slice(1)}`);

// What really changed, from the finished Edit or Write.
export const resultDiff = (result) => {
  const lines = changed((result.structuredPatch ?? []).flatMap((hunk) => hunk.lines));
  const isNew = !lines.length && result.type === "create";
  return asDiff(isNew ? split(result.content).map((l) => `+ ${l}`) : lines);
};

// What an edit asks to do, before it is approved: every line of it.
export const proposedLines = (name, input) => {
  if (name === "Write") return split(input.content).map((l) => `+ ${l}`);
  if (name === "Edit") return [...split(input.old_string).map((l) => `- ${l}`), ...split(input.new_string).map((l) => `+ ${l}`)];
  if (name === "NotebookEdit") return split(input.new_source).map((l) => `+ ${l}`);
  return null;
};
export const proposedDiff = (name, input) => { const lines = name === "NotebookEdit" ? null : proposedLines(name, input); return lines && asDiff(lines); };

// One file of a Codex patch. A new or deleted file comes as its plain text, a changed one as hunks.
export const patchLines = ({ kind, diff }) => {
  if (kind.type !== "update") return split(diff).map((l) => `${kind.type === "add" ? "+" : "-"} ${l}`);
  const lines = diff.split("\n"), hunk = lines.findIndex((l) => l.startsWith("@@"));
  return changed(hunk < 0 ? lines : lines.slice(hunk));
};
export const patchDiff = (change) => asDiff(patchLines(change));

export const gitDiffs = (patch) => patch.split(/^diff --git /m).slice(1).map((part) => {
  const body = part.split("\n"), hunk = body.findIndex((l) => l.startsWith("@@"));
  const named = (prefix) => body.find((l) => l.startsWith(prefix) && !l.endsWith("/dev/null"))?.slice(6);
  return { file: named("+++ b/") ?? named("--- a/") ?? body[0].split(" b/").at(-1), ...asDiff(hunk < 0 ? [] : changed(body.slice(hunk))) };
});

// The plan's own list if it has one, otherwise its lines. The full text always goes along with it.
export const planSteps = (plan) => {
  const lines = plan.split("\n").filter((l) => l.trim());
  const items = lines.filter((l) => /^(\d+[.)]|[-*])\s/.test(l));
  return (items.length > 1 ? items : lines).slice(0, 12).map((l) => oneLine(l.replace(/^(\d+[.)]|[-*]|#+)\s+/, "").replace(/\*\*|`/g, "")));
};

// Which of the SDK's suggestions may be offered as "always". They are passed on whole and unchanged, or not at all.
// - A switch of the mode is left out: "always" for one request must not loosen the whole session.
// - For a chain of commands the SDK proposes one lasting rule for every part ("rm -rf x", "npm run *", "curl ..."), so one key press would allow much more
//   than was read. A chain is only offered a rule for exactly itself. Anything that may be a chain counts as one, also inside quotes.
// - What the SDK wants to be declined by default gets no "always" either.
const CHAIN = /[;&|\n\r`]|\$\(|[<>]\(/;
export const lasting = (command, { suggestions, suppressAlwaysAllowRule, defaultToNo } = {}) => {
  if (suppressAlwaysAllowRule || defaultToNo) return null;
  const updates = (suggestions ?? []).filter((u) => u.type !== "setMode");
  if (!updates.length) return null;
  if (typeof command === "string" && CHAIN.test(command.trim()) && !updates.every((u) => u.rules?.length && u.rules.every((r) => r.ruleContent === command))) return null;
  return updates;
};

// In plain words, what the SDK's suggested permission updates would allow from now on.
export const alwaysText = (updates) => updates.map((u) => {
  const kept = { userSettings: " in every project", projectSettings: " in this project, for everyone", localSettings: " in this project" }[u.destination] ?? " for this session";
  if (u.rules) {
    const rules = `${u.behavior} ${u.rules.map((r) => exact(inOneLine(r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName))).join(", ")}`, one = u.rules.length === 1;
    return `${u.type === "removeRules" ? `remove the ${one ? "rule" : "rules"} ` : u.type === "replaceRules" ? "replace the rules with " : ""}${rules}${kept}`;
  }
  return `${u.type === "addDirectories" ? "work in" : u.type === "removeDirectories" ? "stop working in" : "work only in"} ${u.directories.map((d) => exact(inOneLine(d))).join(", ")}${kept}`;
}).join("; ");
